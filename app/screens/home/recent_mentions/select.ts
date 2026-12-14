// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {General} from '@constants';
import {MAX_RECENT_MENTIONS} from '@constants/canonical';
import {isExpiredBoRPost} from '@utils/bor';

import type ChannelModel from '@typings/database/models/servers/channel';
import type MyChannelModel from '@typings/database/models/servers/my_channel';
import type PostModel from '@typings/database/models/servers/post';

export function selectAccessibleMentions(newestFirst: PostModel[], channels: ChannelModel[], memberships: MyChannelModel[]) {
    const joined = new Set(memberships.map((member) => member.id));
    const accessible = new Set(channels.filter((channel) => (
        channel.type === General.OPEN_CHANNEL || joined.has(channel.id)
    )).map((channel) => channel.id));
    return newestFirst.filter((post) => accessible.has(post.channelId) && !isExpiredBoRPost(post)).slice(0, MAX_RECENT_MENTIONS);
}
