// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {getEmojiFirstAlias} from '@utils/emoji/helpers';

import type ReactionModel from '@typings/database/models/servers/reaction';

export type ReactionsByName = Map<string, Map<string, ReactionModel>>;

export function groupReactions(reactions?: ReactionModel[]): ReactionsByName {
    const groups: ReactionsByName = new Map();
    for (const reaction of reactions ?? []) {
        const alias = getEmojiFirstAlias(reaction.emojiName);
        let users = groups.get(alias);
        if (!users) {
            users = new Map();
            groups.set(alias, users);
        }
        if (!users.has(reaction.userId)) {
            users.set(reaction.userId, reaction);
        }
    }
    return groups;
}

export function orderEmojiTabs(groups: ReactionsByName, previous: string[]): string[] {
    const ordered = new Set(previous.filter((name) => groups.has(name)));
    if (ordered.size === previous.length && ordered.size === groups.size) {
        return previous;
    }
    for (const name of groups.keys()) {
        ordered.add(name);
    }
    return Array.from(ordered);
}
