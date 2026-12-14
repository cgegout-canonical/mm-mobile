// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {General} from '@constants';

import {selectConversations} from './select';

import type ChannelModel from '@typings/database/models/servers/channel';
import type MyChannelModel from '@typings/database/models/servers/my_channel';

function channel(id: string, type: ChannelType, deleteAt = 0, createAt = 1) {
    return {id, type, name: id, displayName: id, shared: false, deleteAt, createAt} as ChannelModel;
}

function membership(id: string, lastPostAt: number, mentionsCount = 0, isUnread = true) {
    return {id, isUnread, mentionsCount, lastPostAt} as MyChannelModel;
}

describe('conversation panel ordering', () => {
    it('returns an empty list without memberships', () => {
        expect(selectConversations([], [], {}, 20)).toEqual([]);
    });

    it('includes read and muted conversations without unread markers, and excludes archived or inaccessible channels', () => {
        const channels = [
            channel('private', General.PRIVATE_CHANNEL), channel('public', General.OPEN_CHANNEL),
            channel('read', General.OPEN_CHANNEL), channel('muted', General.OPEN_CHANNEL),
            channel('archived', General.GM_CHANNEL, 123), channel('other', General.OPEN_CHANNEL),
        ];
        const members = [
            membership('private', 7), membership('public', 5, 2, false),
            membership('muted', 9), membership('read', 10, 0, false), membership('archived', 11, 3),
        ];
        const settings = {muted: {mark_unread: General.MENTION}, public: {mark_unread: General.MENTION}};
        const result = selectConversations([...channels, ...channels], members, settings, 20);
        expect(result.map((r) => [r.channel.id, r.unread, r.mentionsCount])).toEqual([
            ['public', true, 2], ['read', false, 0], ['muted', false, 0], ['private', true, 0],
        ]);
    });

    it('sorts all personal notifications first and grants twenty additional places to the most recent remaining conversations', () => {
        const channels: ChannelModel[] = [];
        const members: MyChannelModel[] = [];
        for (let i = 1; i <= 50; i++) {
            const id = 'channel' + i;
            channels.push(channel(id, General.OPEN_CHANNEL));
            members.push(membership(id, i, i <= 23 ? 1 : 0, i % 2 === 0));
        }
        const result = selectConversations(channels, members, {}, 20);
        expect(result.map((r) => r.lastActivityAt)).toEqual([
            ...Array.from({length: 23}, (_, i) => 23 - i),
            ...Array.from({length: 20}, (_, i) => 50 - i),
        ]);
    });

    it('uses creation time for empty conversations, with a stable channel ID tie-breaker', () => {
        const channels = [channel('b', General.DM_CHANNEL, 0, 100), channel('a', General.GM_CHANNEL), channel('older', General.DM_CHANNEL)];
        const members = [membership('b', 0), membership('a', 100), membership('older', 70)];
        expect(selectConversations(channels, members, {}, 20).map((r) => r.channel.id)).toEqual(['a', 'b', 'older']);
    });
});
