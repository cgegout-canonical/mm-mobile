// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {General} from '@constants';

import {selectUnreadConversations} from './select';

import type ChannelModel from '@typings/database/models/servers/channel';
import type MyChannelModel from '@typings/database/models/servers/my_channel';

function channel(id: string, type: ChannelType, deleteAt = 0) {
    return {id, type, name: id, displayName: id, shared: false, deleteAt} as ChannelModel;
}

function membership(id: string, lastPostAt: number, mentionsCount = 0, isUnread = true) {
    return {id, isUnread, mentionsCount, lastPostAt} as MyChannelModel;
}

describe('unread conversation selection', () => {
    it('returns two empty sections without conversations', () => {
        expect(selectUnreadConversations([], [], {})).toEqual({direct: [], channels: []});
    });

    it('separates groups and channels, includes personal mentions in muted conversations, and excludes read, muted ordinary, archived and inaccessible channels', () => {
        const channels = [
            channel('dm', General.DM_CHANNEL), channel('gm', General.GM_CHANNEL),
            channel('private', General.PRIVATE_CHANNEL), channel('public', General.OPEN_CHANNEL),
            channel('read', General.DM_CHANNEL), channel('muted', General.OPEN_CHANNEL),
            channel('archived', General.GM_CHANNEL, 123), channel('other', General.OPEN_CHANNEL),
        ];
        const members = [
            membership('dm', 4), membership('gm', 2, 1, false),
            membership('private', 7), membership('public', 5, 2),
            membership('muted', 9), membership('read', 10, 0, false), membership('archived', 11, 3),
        ];
        const settings = {muted: {mark_unread: General.MENTION}, gm: {mark_unread: General.MENTION}};
        const result = selectUnreadConversations([...channels, channels[0], channels[1]], members, settings);
        expect(result.direct.map((r) => r.channel.id)).toEqual(['gm', 'dm']);
        expect(result.channels.map((r) => r.channel.id)).toEqual(['public', 'private']);
    });

    it('prioritizes unlimited personal notifications and independently caps and sorts the remaining rows in each section', () => {
        const channels: ChannelModel[] = [];
        const members: MyChannelModel[] = [];
        for (const type of [General.DM_CHANNEL, General.OPEN_CHANNEL]) {
            for (let i = 0; i < 50; i++) {
                const id = type + i;
                channels.push(channel(id, type));
                members.push(membership(id, i, i < 23 ? 1 : 0));
            }
        }
        const {direct, channels: regular} = selectUnreadConversations(channels, members, {});
        for (const section of [direct, regular]) {
            expect(section.map((row) => row.lastPostAt)).toEqual([
                ...Array.from({length: 23}, (_, i) => 22 - i),
                ...Array.from({length: 20}, (_, i) => 49 - i),
            ]);
        }
    });
});
