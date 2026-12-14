// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MAX_RECENT_UNREAD_CHANNELS, MAX_RECENT_UNREAD_DMS} from '@constants/canonical';
import {isUnreadChannel} from '@utils/categories';
import {isDMorGM} from '@utils/channel';

import type ChannelModel from '@typings/database/models/servers/channel';
import type MyChannelModel from '@typings/database/models/servers/my_channel';

export type Conversation = {
    channel: ChannelModel;
    displayName: string;
    name: string;
    type: ChannelType;
    shared: boolean;
    lastPostAt: number;
    mentionsCount: number;
};

export function selectUnreadConversations(
    channels: ChannelModel[], memberships: MyChannelModel[], settings: Record<string, Partial<ChannelNotifyProps>>,
) {
    const byId = new Map(memberships.map((member) => [member.id, member]));
    const direct: Conversation[] = [];
    const channelsList: Conversation[] = [];
    for (const channel of channels) {
        const member = byId.get(channel.id);
        if (!member || channel.deleteAt || !isUnreadChannel(member, settings[channel.id])) {
            continue;
        }

        // Consume each membership once, even when channel records overlap.
        byId.delete(channel.id);
        const rows = isDMorGM(channel) ? direct : channelsList;
        rows.push({
            channel,
            displayName: channel.displayName,
            name: channel.name,
            type: channel.type,
            shared: channel.shared,
            lastPostAt: member.lastPostAt,
            mentionsCount: member.mentionsCount,
        });
    }

    return {
        direct: prioritize(direct, MAX_RECENT_UNREAD_DMS),
        channels: prioritize(channelsList, MAX_RECENT_UNREAD_CHANNELS),
    };
}

function prioritize(rows: Conversation[], limit: number) {
    rows.sort((a, b) => b.lastPostAt - a.lastPostAt || a.channel.id.localeCompare(b.channel.id));
    const personal: Conversation[] = [];
    const other: Conversation[] = [];
    for (const row of rows) {
        if (row.mentionsCount > 0) {
            personal.push(row);
        } else if (other.length < limit) {
            other.push(row);
        }
    }
    return personal.concat(other);
}
