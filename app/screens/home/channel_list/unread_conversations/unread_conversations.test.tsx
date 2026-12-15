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
jest.mock('@screens/navigation', () => ({navigateToScreen: jest.fn()}));

const row = (id: string, type: ChannelType): Conversation => ({
    channel: {id} as ChannelModel,
    displayName: id,
    name: id,
    lastActivityAt: 123,
    unread: false,
    mentionsCount: 0,
    shared: false,
    type,
});

it.each([
    ['direct', 'Direct messages', General.GM_CHANNEL],
    ['channels', 'Channels', General.PRIVATE_CHANNEL],
] as const)('shows only the %s panel, preserves collapse state, and opens an item', (panel, title, type) => {
    const props = {panel, isTablet: false, hasChannels: true, timezone: 'UTC', conversations: [row('first', type)]};
    const view = renderWithIntlAndTheme(<UnreadConversations {...props}/>);
    expect(view.queryByText(title)).toBeNull();
    const search = view.getByRole('button', {name: 'Search people and channels'});
    expect(view.getByTestId('canonical.home.row.first').props.accessibilityLabel).not.toContain('Unread');
    expect(search.props.accessibilityActions).toEqual([{name: 'toggleList', label: 'Collapse conversations'}]);
    fireEvent(search, 'accessibilityAction', {nativeEvent: {actionName: 'toggleList'}});
    expect(view.queryByTestId('canonical.home.row.first')).toBeNull();

    const updated = {...props, conversations: [{...row('updated', type), unread: true}]};
    view.rerender(<UnreadConversations {...updated}/>);
    expect(view.queryByTestId('canonical.home.row.updated')).toBeNull();
    fireEvent.press(view.getByRole('button', {name: 'Show conversations'}));
    const item = view.getByTestId('canonical.home.row.updated');
    expect(item.props.accessibilityLabel).toContain('Unread');
    fireEvent.press(item);
    expect(switchToChannelById).toHaveBeenCalledWith('https://local.test', 'updated');
});

it('renders cached conversations offline and hydrates missing names once after reconnecting', () => {
    const group = {...row('unknown', General.GM_CHANNEL), displayName: ''};
    const conversations = [group];
    const props = {panel: 'direct' as const, isTablet: false, hasChannels: true, timezone: 'UTC', conversations};
    const connection = jest.mocked(useNetInfo);
    connection.mockReturnValue({...connection(), isConnected: false});
    const view = renderWithIntlAndTheme(<UnreadConversations {...props}/>);
    expect(view.getByTestId('canonical.home.row.unknown')).toBeVisible();
    expect(fetchDirectChannelsInfo).not.toHaveBeenCalled();

    connection.mockReturnValue({...connection(), isConnected: true});
    view.rerender(<UnreadConversations {...props}/>);
    expect(fetchDirectChannelsInfo).toHaveBeenCalledWith('https://local.test', [group.channel]);
    const updated = {...props, conversations: [{...group, mentionsCount: 2}]};
    view.rerender(<UnreadConversations {...updated}/>);
    expect(fetchDirectChannelsInfo).toHaveBeenCalledTimes(1);
});
