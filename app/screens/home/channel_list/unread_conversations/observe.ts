// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q, type Database} from '@nozbe/watermelondb';
import {combineLatest, map} from 'rxjs';

import {MM_TABLES} from '@constants/database';
import {observeAllMyChannelNotifyProps} from '@queries/servers/channel';

import {selectUnreadConversations} from './select';

import type ChannelModel from '@typings/database/models/servers/channel';
import type MyChannelModel from '@typings/database/models/servers/my_channel';

export function observeUnreadConversations(database: Database) {
    const {CHANNEL, MY_CHANNEL} = MM_TABLES.SERVER;
    const unread = Q.or(Q.where('is_unread', true), Q.where('mentions_count', Q.gt(0)));
    const channels = database.get<ChannelModel>(CHANNEL).query(Q.where('delete_at', 0), Q.on(MY_CHANNEL, unread));
    const memberships = database.get<MyChannelModel>(MY_CHANNEL).query(unread);

    return combineLatest([
        channels.observeWithColumns(['display_name', 'name', 'type', 'shared']),
        memberships.observeWithColumns(['last_post_at', 'is_unread', 'mentions_count']),
        observeAllMyChannelNotifyProps(database),
    ]).pipe(map(([cs, members, settings]) => selectUnreadConversations(cs, members, settings)));
}
