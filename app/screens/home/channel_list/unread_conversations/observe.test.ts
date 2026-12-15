// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {firstValueFrom} from 'rxjs';

import {markChannelAsViewed} from '@actions/local/channel';
import {General} from '@constants';
import DatabaseManager from '@database/manager';
import {getMyChannel, prepareAllMyChannels} from '@queries/servers/channel';
import TestHelper from '@test/test_helper';

import {observeConversations} from './observe';

import type {Conversation} from './select';

describe('reactive conversation panels', () => {
    const server = 'unread.home.test';

    afterEach(async () => {
        await DatabaseManager.deleteServerDatabase(server);
    });

    it('keeps all personal notifications plus 20 recent DMs or 40 recent joined channels', async () => {
        await DatabaseManager.init([server]);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(server);
        const channels: Channel[] = [];
        const members: ChannelMembership[] = [];
        for (const type of [General.DM_CHANNEL, General.OPEN_CHANNEL]) {
            for (let i = 1; i <= 45; i++) {
                const id = type + i;
                channels.push(TestHelper.fakeChannel({id, type, total_msg_count: 10, last_post_at: i}));
                members.push(TestHelper.fakeMyChannel({channel_id: id, user_id: 'me', msg_count: 10, mention_count: i <= 2 ? 1 : 0}));
            }
        }
        await operator.batchRecords((await Promise.all(await prepareAllMyChannels(operator, channels, members, false))).flat(), 'test');

        const expected = (size: number) => [2, 1, ...Array.from({length: size}, (_, i) => 45 - i)];
        const direct = await firstValueFrom(observeConversations(database, 'direct'));
        const joined = await firstValueFrom(observeConversations(database, 'channels'));
        expect(direct.map((r) => r.lastActivityAt)).toEqual(expected(20));
        expect(joined.map((r) => r.lastActivityAt)).toEqual(expected(40));
    });

    it('tracks locally cached unread, mute, mention, activity and read-state changes as sync resumes', async () => {
        await DatabaseManager.init([server]);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(server);
        let channels: Conversation[] = [];
        let direct: Conversation[] = [];
        const sync = async (id: string, time: number, msgCount: number, mentionCount: number, mute: boolean, type: ChannelType = General.OPEN_CHANNEL) => {
            const c = TestHelper.fakeChannel({id, type, team_id: 'team', total_msg_count: 10, last_post_at: time});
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
        await sync('dm', 7, 10, 0, false, General.DM_CHANNEL);
        await sync('group', 6, 8, 1, false, General.GM_CHANNEL);
        const dmSubscription = observeConversations(database, 'direct').subscribe((result) => {
            direct = result;
        });
        const channelSubscription = observeConversations(database, 'channels').subscribe((result) => {
            channels = result;
        });
        try {
            expect(channels.map((r) => r.channel.id)).toEqual(['one']);
            expect(direct.map((r) => r.channel.id)).toEqual(['group', 'dm']);
            await sync('two', 10, 0, 0, false, General.PRIVATE_CHANNEL);
            expect(channels.map((r) => r.channel.id)).toEqual(['two', 'one']);
            await sync('one', 12, 0, 0, false);
            expect(channels.map((r) => r.channel.id)).toEqual(['one', 'two']);
            await sync('one', 12, 0, 0, true);
            expect(channels.map((r) => [r.channel.id, r.unread])).toEqual([['one', false], ['two', true]]);
            await sync('one', 12, 0, 3, true);
            expect(channels.map((r) => [r.channel.id, r.mentionsCount])).toEqual([['one', 3], ['two', 0]]);

            // Opening a conversation writes only MyChannel; Channel and settings stay unchanged.
            await markChannelAsViewed(server, 'two');
            await sync('two', 18, 10, 0, false);
            expect(channels.map((r) => r.channel.id)).toEqual(['one', 'two']);
            await markChannelAsViewed(server, 'one');
            expect(channels.map((r) => [r.channel.id, r.mentionsCount, r.unread])).toEqual([['two', 0, false], ['one', 0, false]]);
            await sync('dm', 14, 8, 2, false, General.DM_CHANNEL);
            expect(direct.map((r) => [r.channel.id, r.mentionsCount])).toEqual([['dm', 2], ['group', 1]]);
            await sync('dm', 14, 10, 0, false, General.DM_CHANNEL);
            expect(direct.map((r) => [r.channel.id, r.unread])).toEqual([['group', true], ['dm', false]]);

            const departed = await getMyChannel(database, 'two');
            expect(departed).toBeDefined();
            await database.write(() => departed!.destroyPermanently());
            expect(channels.map((r) => r.channel.id)).toEqual(['one']);
        } finally {
            dmSubscription.unsubscribe();
            channelSubscription.unsubscribe();
        }
    });
});
