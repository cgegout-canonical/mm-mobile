// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useDatabase} from '@nozbe/watermelondb/react';
import {useFocusEffect} from '@react-navigation/native';
import React, {type ComponentProps, useCallback, useState} from 'react';
import {combineLatest, distinctUntilChanged, map} from 'rxjs';

import {observeCurrentUser} from '@queries/servers/user';
import {getUserTimezone} from '@utils/user';

import {observeConversations} from './observe';
import UnreadConversations from './unread_conversations';

import type {Database} from '@nozbe/watermelondb';

type PanelProps = ComponentProps<typeof UnreadConversations>;
type Rows = Pick<PanelProps, 'conversations' | 'timezone'>;
type Props = Omit<PanelProps, keyof Rows>;
type Snapshot = {database: Database; panel: Props['panel']} & ({rows: Rows} | {error: unknown});

export default function ConversationPanel(props: Props) {
    const database = useDatabase();
    const {panel} = props;
    const [snapshot, setSnapshot] = useState<Snapshot>();

    useFocusEffect(useCallback(() => {
        const subscription = combineLatest({
            conversations: observeConversations(database, panel),
            timezone: observeCurrentUser(database).pipe(map(getUserTimezone), distinctUntilChanged()),
        }).subscribe({
            next: (rows) => setSnapshot({database, panel, rows}),
            error: (error: unknown) => setSnapshot({database, panel, error}),
        });
        return () => subscription.unsubscribe();
    }, [database, panel]));

    // Keep the list mounted across focus changes, but never render a previous server's rows.
    if (snapshot?.database !== database || snapshot.panel !== panel) {
        return null;
    }
    if ('error' in snapshot) {
        throw snapshot.error;
    }
    return (
        <UnreadConversations
            {...props}
            {...snapshot.rows}
        />
    );
}
