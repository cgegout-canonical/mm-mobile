// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {distinctUntilChanged, map} from 'rxjs';

import {observeCurrentUser} from '@queries/servers/user';
import {getUserTimezone} from '@utils/user';

import {observeUnreadConversations} from './observe';
import UnreadConversations from './unread_conversations';

import type {WithDatabaseArgs} from '@typings/database/database';

export default withDatabase(withObservables([], ({database}: WithDatabaseArgs) => ({
    conversations: observeUnreadConversations(database),
    timezone: observeCurrentUser(database).pipe(map(getUserTimezone), distinctUntilChanged()),
}))(UnreadConversations));
