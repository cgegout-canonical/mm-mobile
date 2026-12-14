// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q} from '@nozbe/watermelondb';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {combineLatest, map, of, switchMap} from 'rxjs';

import {queryChannelsById, queryMyChannelsByChannelIds} from '@queries/servers/channel';
import {queryPostsById} from '@queries/servers/post';
import {observeRecentMentions} from '@queries/servers/system';
import {observeCurrentUser} from '@queries/servers/user';

import RecentMentionsScreen from './recent_mentions';
import {selectAccessibleMentions} from './select';

import type {WithDatabaseArgs} from '@typings/database/database';

export function observeLatestMentions(database: WithDatabaseArgs['database']) {
    return observeRecentMentions(database).pipe(
        switchMap((ids) => (ids.length ? queryPostsById(database, ids).extend(
            Q.where('delete_at', 0),
            Q.sortBy('create_at', Q.desc),
            Q.sortBy('id', Q.asc),
        ).observeWithColumns(['channel_id', 'create_at']) : of([]))),
        switchMap((posts) => {
            if (!posts.length) {
                return of([]);
            }
            const channelIds = [...new Set(posts.map((post) => post.channelId))];

            // Results can outlive a channel membership in the offline search cache.
            // Filter before applying the limit so inaccessible rows leave no gaps.
            return combineLatest([
                queryChannelsById(database, channelIds).observeWithColumns(['type']),
                queryMyChannelsByChannelIds(database, channelIds).observe(),
            ]).pipe(map(([channels, memberships]) => selectAccessibleMentions(posts, channels, memberships)));
        }),
    );
}

const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({
    currentUser: observeCurrentUser(database),
    mentions: observeLatestMentions(database),
}));

export default withDatabase(enhance(RecentMentionsScreen));
