// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {distinctUntilChanged, map} from 'rxjs';

import {observeCurrentUser} from '@queries/servers/user';
import {getUserTimezone} from '@utils/user';

import {observeConversations} from './observe';
import UnreadConversations from './unread_conversations';

import type {ConversationPanel} from './select';
import type {WithDatabaseArgs} from '@typings/database/database';

export default withDatabase(withObservables(['panel'], ({database, panel}: WithDatabaseArgs & {panel: ConversationPanel}) => ({
    conversations: observeConversations(database, panel),
    timezone: observeCurrentUser(database).pipe(map(getUserTimezone), distinctUntilChanged()),
}))(UnreadConversations));
