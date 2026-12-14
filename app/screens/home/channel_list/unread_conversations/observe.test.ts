// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@database/manager';
import {prepareAllMyChannels} from '@queries/servers/channel';
import TestHelper from '@test/test_helper';

import {observeUnreadConversations} from './observe';

import type {selectUnreadConversations} from './select';

describe('reactive offline Home', () => {
    const server = 'unread.home.test';

    afterEach(async () => {
        await DatabaseManager.deleteServerDatabase(server);
    });

    it('tracks locally cached unread, mute, mention, activity and read-state changes as sync resumes', async () => {
        await DatabaseManager.init([server]);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(server);
        let latest: ReturnType<typeof selectUnreadConversations> = {direct: [], channels: []};
        const sync = async (id: string, time: number, msgCount: number, mentionCount: number, mute: boolean) => {
            const c = TestHelper.fakeChannel({id, team_id: 'team', total_msg_count: 10, last_post_at: time});
            const member = TestHelper.fakeMyChannel({
                channel_id: id,
                user_id: 'me',
                msg_count: msgCount,
                mention_count: mentionCount,
                notify_props: {mark_unread: mute ? 'mention' : 'all'},
            });
            await operator.batchRecords((await Promise.all(await prepareAllMyChannels(operator, [c], [member], false))).flat(), 'test');
        };

        // Cached state must be the first emission when the screen mounts without a connection.
        await sync('one', 5, 0, 0, false);
        const subscription = observeUnreadConversations(database).subscribe((result) => {
            latest = result;
        });
        try {
            expect(latest.channels.map((r) => r.channel.id)).toEqual(['one']);
            await sync('two', 10, 0, 0, false);
            expect(latest.channels.map((r) => r.channel.id)).toEqual(['two', 'one']);
            await sync('one', 12, 0, 0, false);
            expect(latest.channels.map((r) => r.channel.id)).toEqual(['one', 'two']);
            await sync('one', 12, 0, 0, true);
            expect(latest.channels.map((r) => r.channel.id)).toEqual(['two']);
            await sync('one', 12, 0, 3, true);
            expect(latest.channels.map((r) => [r.channel.id, r.mentionsCount])).toEqual([['one', 3], ['two', 0]]);
            await sync('one', 12, 10, 0, true);
            await sync('two', 10, 10, 0, false);
            expect(latest.channels).toEqual([]);
        } finally {
            subscription.unsubscribe();
        }
    });
});
