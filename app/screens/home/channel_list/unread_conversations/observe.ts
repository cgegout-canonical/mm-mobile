// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q, type Database} from '@nozbe/watermelondb';
import {combineLatest, map} from 'rxjs';

import {General} from '@constants';
import {MAX_RECENT_CHANNELS, MAX_RECENT_DMS} from '@constants/canonical';
import {MM_TABLES} from '@constants/database';
import {observeAllMyChannelNotifyProps, queryChannelsByTypes} from '@queries/servers/channel';

import {type ConversationPanel, selectConversations} from './select';

import type MyChannelModel from '@typings/database/models/servers/my_channel';

export function observeConversations(database: Database, panel: ConversationPanel) {
    const {CHANNEL, MY_CHANNEL} = MM_TABLES.SERVER;
    const types = panel === 'direct' ? [General.DM_CHANNEL, General.GM_CHANNEL] : [General.OPEN_CHANNEL, General.PRIVATE_CHANNEL];
    const limit = panel === 'direct' ? MAX_RECENT_DMS : MAX_RECENT_CHANNELS;
    const active = Q.where('delete_at', 0);
    const channels = queryChannelsByTypes(database, types).extend(active, Q.on(MY_CHANNEL, 'id', Q.notEq('')));
    const memberships = database.get<MyChannelModel>(MY_CHANNEL).query(Q.on(CHANNEL, [active, Q.where('type', Q.oneOf(types))]));

    return combineLatest([
        channels.observeWithColumns(['display_name', 'name', 'type', 'shared', 'create_at']),
        memberships.observeWithColumns(['last_post_at', 'is_unread', 'mentions_count']),
        observeAllMyChannelNotifyProps(database),
    ]).pipe(map(([cs, members, settings]) => selectConversations(cs, members, settings, limit)));
}
