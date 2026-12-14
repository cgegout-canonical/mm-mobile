// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {groupReactions, orderEmojiTabs} from './group_reactions';

import type ReactionModel from '@typings/database/models/servers/reaction';

function reaction(emojiName: string, userId: string): ReactionModel {
    return {emojiName, userId} as ReactionModel;
}

it('groups aliases and keeps the first reaction from each user per emoji in input order', () => {
    const first = reaction('thumbsup', 'second-user');
    const custom = reaction('my-custom-emoji', 'second-user');
    const second = reaction('+1', 'first-user');
    const duplicate = reaction('+1', 'second-user');
    const groups = groupReactions([first, custom, second, duplicate]);

    expect(Array.from(groups.keys())).toEqual(['+1', 'my-custom-emoji']);
    expect(Array.from(groups.get('+1')!.values())).toEqual([first, second]);
    expect(Array.from(groups.get('my-custom-emoji')!.values())).toEqual([custom]);
});

it('preserves surviving tab order and appends new emoji after them', () => {
    const groups = groupReactions(['wave', 'joy', 'custom', 'heart'].map((name) => reaction(name, 'user')));
    const tabs = orderEmojiTabs(groups, ['heart', 'removed', 'joy']);
    expect(tabs).toEqual(['heart', 'joy', 'wave', 'custom']);
    expect(orderEmojiTabs(groups, tabs)).toBe(tabs);
    expect(orderEmojiTabs(groupReactions(), tabs)).toEqual([]);
});
