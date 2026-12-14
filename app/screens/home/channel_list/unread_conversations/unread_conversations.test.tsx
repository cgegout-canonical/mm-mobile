// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useNetInfo} from '@react-native-community/netinfo';
import {fireEvent} from '@testing-library/react-native';
import React from 'react';

import {fetchDirectChannelsInfo, switchToChannelById} from '@actions/remote/channel';
import {General} from '@constants';
import {renderWithIntlAndTheme} from '@test/intl-test-helper';

import UnreadConversations from './unread_conversations';

import type {Conversation} from './select';
import type ChannelModel from '@typings/database/models/servers/channel';

jest.mock('@react-native-community/netinfo', () => ({
    ...jest.requireActual('@react-native-community/netinfo'),
    useNetInfo: jest.fn(() => ({isConnected: true})),
}));
jest.mock('@actions/remote/channel', () => ({fetchDirectChannelsInfo: jest.fn(), switchToChannelById: jest.fn()}));
jest.mock('@context/server', () => ({useServerUrl: () => 'https://local.test'}));
jest.mock('@managers/performance_metrics_manager');
jest.mock('@components/conversation_search_field', () => 'ConversationSearchField');

const row = (id: string, type: ChannelType): Conversation => ({
    channel: {id} as ChannelModel,
    displayName: id,
    name: id,
    lastPostAt: 123,
    mentionsCount: 0,
    shared: false,
    type,
});

it('preserves each section’s collapse state through live updates and opens the selected channel', () => {
    const group = row('group', General.GM_CHANNEL);
    const regular = row('private', General.PRIVATE_CHANNEL);
    const props = {isTablet: false, hasChannels: true, timezone: 'UTC', conversations: {direct: [group], channels: [regular]}};
    const view = renderWithIntlAndTheme(<UnreadConversations {...props}/>);
    const direct = view.getByRole('button', {name: 'Direct messages'});
    fireEvent.press(direct);
    expect(view.queryByTestId('canonical.home.row.group')).toBeNull();
    expect(view.getByTestId('canonical.home.row.private')).toBeVisible();

    const updated = {...props, conversations: {direct: [group], channels: [row('updated', General.OPEN_CHANNEL)]}};
    view.rerender(<UnreadConversations {...updated}/>);
    expect(view.queryByTestId('canonical.home.row.group')).toBeNull();
    fireEvent.press(view.getByRole('button', {name: 'Channels'}));
    expect(view.queryByTestId('canonical.home.row.updated')).toBeNull();
    fireEvent.press(view.getByRole('button', {name: 'Direct messages'}));
    fireEvent.press(view.getByTestId('canonical.home.row.group'));
    expect(switchToChannelById).toHaveBeenCalledWith('https://local.test', 'group');
});

it('renders cached conversations offline and hydrates missing names once after reconnecting', () => {
    const group = {...row('unknown', General.GM_CHANNEL), displayName: ''};
    const conversations = {direct: [group], channels: []};
    const props = {isTablet: false, hasChannels: true, timezone: 'UTC', conversations};
    const connection = jest.mocked(useNetInfo);
    connection.mockReturnValue({...connection(), isConnected: false});
    const view = renderWithIntlAndTheme(<UnreadConversations {...props}/>);
    expect(view.getByTestId('canonical.home.row.unknown')).toBeVisible();
    expect(fetchDirectChannelsInfo).not.toHaveBeenCalled();

    connection.mockReturnValue({...connection(), isConnected: true});
    view.rerender(<UnreadConversations {...props}/>);
    expect(fetchDirectChannelsInfo).toHaveBeenCalledWith('https://local.test', [group.channel]);
    const updated = {...props, conversations: {direct: [{...group, mentionsCount: 2}], channels: []}};
    view.rerender(<UnreadConversations {...updated}/>);
    expect(fetchDirectChannelsInfo).toHaveBeenCalledTimes(1);
});
