// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useDatabase} from '@nozbe/watermelondb/react';
import {act, render} from '@testing-library/react-native';
import React from 'react';
import {BehaviorSubject, of} from 'rxjs';

import {observeCurrentUser} from '@queries/servers/user';

import {observeConversations} from './observe';

import ConversationPanel from './index';

import type {Conversation} from './select';
import type {Database} from '@nozbe/watermelondb';

let mockFocused = true;

jest.mock('@react-navigation/native', () => ({
    useFocusEffect: (effect: () => () => void) => {
        const {useEffect} = jest.requireActual('react');
        const focused = mockFocused;
        useEffect(() => (focused ? effect() : undefined), [effect, focused]);
    },
}));
jest.mock('@nozbe/watermelondb/react', () => ({useDatabase: jest.fn()}));
jest.mock('@queries/servers/user', () => ({observeCurrentUser: jest.fn()}));
jest.mock('./observe', () => ({observeConversations: jest.fn()}));
jest.mock('./unread_conversations', () => {
    const {Text} = jest.requireActual('react-native');
    return function MockConversationRows({conversations}: {conversations: Conversation[]}) {
        return <Text testID='rows'>{conversations[0]?.mentionsCount}</Text>;
    };
});

it('resubscribes on focus, preserves the list through blur, and clears rows on a server switch', () => {
    const database = {} as Database;
    const secondDatabase = {} as Database;
    const row = {name: 'from first server', mentionsCount: 1} as Conversation;
    const rows = new BehaviorSubject([row]);
    jest.mocked(useDatabase).mockReturnValue(database);
    jest.mocked(observeCurrentUser).mockReturnValue(of(undefined));
    jest.mocked(observeConversations).mockReturnValue(rows);
    const panel = () => (
        <ConversationPanel
            panel='channels'
            isTablet={false}
            hasChannels={true}
        />
    );
    const view = render(panel());
    const list = view.getByTestId('rows');
    expect(list).toHaveTextContent('1');

    mockFocused = false;
    view.rerender(panel());
    const read = {...row, mentionsCount: 0};
    act(() => rows.next([read]));
    expect(rows.observed).toBe(false);
    expect(list).toHaveTextContent('1');

    mockFocused = true;
    view.rerender(panel());
    expect(view.getByTestId('rows')).toBe(list);
    expect(list).toHaveTextContent('0');
    expect(rows.observed).toBe(true);

    mockFocused = false;
    jest.mocked(useDatabase).mockReturnValue(secondDatabase);
    view.rerender(panel());
    expect(view.queryByTestId('rows')).toBeNull();
});
