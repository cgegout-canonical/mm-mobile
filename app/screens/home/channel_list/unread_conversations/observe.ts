// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q, type Database} from '@nozbe/watermelondb';
import {combineLatest, map} from 'rxjs';

import {General} from '@constants';
import {MAX_RECENT_CHANNELS, MAX_RECENT_DMS} from '@constants/canonical';
import {observeAllMyChannelNotifyProps, queryAllMyChannel, queryChannelsByTypes} from '@queries/servers/channel';

import {type ConversationPanel, selectConversations} from './select';

export function observeConversations(database: Database, panel: ConversationPanel) {
    const types = panel === 'direct' ? [General.DM_CHANNEL, General.GM_CHANNEL] : [General.OPEN_CHANNEL, General.PRIVATE_CHANNEL];
    const limit = panel === 'direct' ? MAX_RECENT_DMS : MAX_RECENT_CHANNELS;
    const channels = queryChannelsByTypes(database, types).extend(Q.where('delete_at', 0));

    // Observe read receipts directly on MyChannel. A receipt can change the panel's
    // order without changing any Channel records or the set of joined channels.
    return combineLatest([
        channels.observeWithColumns(['display_name', 'name', 'type', 'shared', 'create_at']),
        queryAllMyChannel(database).observeWithColumns(['last_post_at', 'is_unread', 'mentions_count']),
        observeAllMyChannelNotifyProps(database),
    ]).pipe(map(([cs, members, settings]) => selectConversations(cs, members, settings, limit)));
}
