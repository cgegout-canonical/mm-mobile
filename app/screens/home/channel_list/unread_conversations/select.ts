// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {isUnreadChannel} from '@utils/categories';

import type ChannelModel from '@typings/database/models/servers/channel';
import type MyChannelModel from '@typings/database/models/servers/my_channel';

export type ConversationPanel = 'direct' | 'channels';

export type Conversation = {
    channel: ChannelModel;
    displayName: string;
    name: string;
    type: ChannelType;
    shared: boolean;
    lastActivityAt: number;
    unread: boolean;
    mentionsCount: number;
};

export function selectConversations(
    channels: ChannelModel[], memberships: MyChannelModel[], settings: Record<string, Partial<ChannelNotifyProps>>, limit: number,
) {
    const byId = new Map(memberships.map((member) => [member.id, member]));
    const personal: Conversation[] = [];
    const recent: Conversation[] = [];
    for (const channel of channels) {
        const member = byId.get(channel.id);
        if (!member || channel.deleteAt) {
            continue;
        }

        byId.delete(channel.id);
        const rows = member.mentionsCount > 0 ? personal : recent;
        rows.push({
            channel,
            displayName: channel.displayName,
            name: channel.name,
            type: channel.type,
            shared: channel.shared,
            lastActivityAt: member.lastPostAt || channel.createAt,
            unread: isUnreadChannel(member, settings[channel.id]),
            mentionsCount: member.mentionsCount,
        });
    }

    return personal.sort(byActivity).concat(recent.sort(byActivity).slice(0, limit));
}

function byActivity(a: Conversation, b: Conversation) {
    return b.lastActivityAt - a.lastActivityAt || a.channel.id.localeCompare(b.channel.id);
}
