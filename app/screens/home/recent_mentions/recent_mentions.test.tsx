// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useNetInfo} from '@react-native-community/netinfo';
import {useIsFocused} from '@react-navigation/native';
import React from 'react';
import {DeviceEventEmitter} from 'react-native';
import {firstValueFrom} from 'rxjs';

import {showPermalink} from '@actions/remote/permalink';
import {fetchRecentMentions} from '@actions/remote/search';
import {ActionType, Events, General} from '@constants';
import {MAX_RECENT_MENTIONS} from '@constants/canonical';
import {SYSTEM_IDENTIFIERS} from '@constants/database';
import {getMyChannel} from '@queries/servers/channel';
import {act, fireEvent, renderWithEverything, waitFor} from '@test/intl-test-helper';
import TestHelper from '@test/test_helper';

import RecentMentions, {observeLatestMentions} from './index';

import type ServerDataOperator from '@database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@react-navigation/native', () => ({useIsFocused: jest.fn()}));
jest.mock('@react-native-community/netinfo', () => ({
    ...jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock.js'),
    useNetInfo: jest.fn(),
}));
jest.mock('@actions/remote/search', () => ({fetchRecentMentions: jest.fn()}));
jest.mock('@actions/remote/permalink', () => ({showPermalink: jest.fn()}));
jest.mock('@hooks/android_home_tab_back_handler', () => jest.fn());

describe('Recent Mentions', () => {
    const serverUrl = 'https://example.com';
    let database: Database;
    let operator: ServerDataOperator;

    const connect = (connected: boolean) => jest.mocked(useNetInfo).mockReturnValue(
        {...jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock.js').default, isConnected: connected},
    );

    async function cacheMentions(count: number, overrides: Partial<Post> = {}) {
        const posts = Array.from({length: count}, (_, i) => TestHelper.fakePost({
            id: 'mention' + i,
            user_id: TestHelper.basicUser!.id,
            channel_id: TestHelper.basicChannel!.id,
            create_at: 1000 + i,
            message: 'Test preview ' + i,
            ...overrides,
        }));
        const ids = posts.map((post) => post.id);
        await operator.handlePosts({actionType: ActionType.POSTS.RECEIVED_IN_CHANNEL, posts, order: ids, prepareRecordsOnly: false});
        await operator.handleSystem({systems: [{id: SYSTEM_IDENTIFIERS.RECENT_MENTIONS, value: JSON.stringify(ids)}], prepareRecordsOnly: false});
        return posts;
    }

    beforeEach(async () => {
        jest.clearAllMocks();
        const server = await TestHelper.setupServerDatabase(serverUrl);
        database = server.database;
        operator = server.operator;
        connect(true);
        jest.mocked(useIsFocused).mockReturnValue(true);
        jest.mocked(fetchRecentMentions).mockResolvedValue({posts: [], order: []});
    });

    afterEach(async () => {
        await TestHelper.tearDown(serverUrl);
    });

    it('selects the newest cached posts independently of the stored ID order and caps them at the configured limit', async () => {
        const posts = await cacheMentions(MAX_RECENT_MENTIONS + 4);
        const latest = await firstValueFrom(observeLatestMentions(database));
        expect(latest.map((p) => p.id)).toEqual(posts.reverse().slice(0, MAX_RECENT_MENTIONS).map((p) => p.id));
    });

    it('renders the empty state, then a cached mention, and opens its permalink', async () => {
        const view = renderWithEverything(<RecentMentions/>, {database, serverUrl});
        expect(await view.findByTestId('recent_mentions.empty.title')).toBeVisible();
        await act(async () => {
            await cacheMentions(1);
        });
        expect(await view.findByText('Test preview 0')).toBeVisible();
        fireEvent.press(view.getByTestId('recent_mentions.post_list.post.mention0'));
        expect(showPermalink).toHaveBeenCalledWith(serverUrl, '', 'mention0');
    });

    it('preserves the current username and highlights only its mention in the preview', async () => {
        const username = 'sample.user';
        const user = {...TestHelper.basicUser!, username, update_at: TestHelper.basicUser!.update_at + 1};
        await operator.handleUsers({users: [user], prepareRecordsOnly: false});
        await cacheMentions(1, {message: 'Check this, @' + username + '!'});
        const view = renderWithEverything(<RecentMentions/>, {database, serverUrl});
        const mention = await view.findByText('@' + username);
        expect(mention).toHaveStyle({fontWeight: '700'});
    });

    it('removes a cached private-channel preview immediately when membership is revoked', async () => {
        await operator.handleChannel({
            channels: [{...TestHelper.basicChannel!, type: General.PRIVATE_CHANNEL, update_at: TestHelper.basicChannel!.update_at + 1}],
            prepareRecordsOnly: false,
        });
        await cacheMentions(1);
        const view = renderWithEverything(<RecentMentions/>, {database, serverUrl});
        expect(await view.findByText('Test preview 0')).toBeVisible();
        const member = await getMyChannel(database, TestHelper.basicChannel!.id);
        await act(async () => {
            await database.write(() => member!.destroyPermanently());
        });
        expect(view.queryByText('Test preview 0')).toBeNull();
    });

    it('uses the cache offline, refreshes when connectivity returns, and refreshes only for mentions on this server', async () => {
        connect(false);
        await cacheMentions(1);
        const view = renderWithEverything(<RecentMentions/>, {database, serverUrl});
        expect(await view.findByText('Test preview 0')).toBeVisible();
        expect(fetchRecentMentions).not.toHaveBeenCalled();
        connect(true);
        view.rerender(<RecentMentions/>);
        await waitFor(() => expect(fetchRecentMentions).toHaveBeenCalledTimes(1));
        await act(async () => DeviceEventEmitter.emit(Events.RECENT_MENTION_RECEIVED, 'https://other.example.com'));
        expect(fetchRecentMentions).toHaveBeenCalledTimes(1);
        await act(async () => DeviceEventEmitter.emit(Events.RECENT_MENTION_RECEIVED, serverUrl));
        expect(fetchRecentMentions).toHaveBeenCalledTimes(2);
    });
});
