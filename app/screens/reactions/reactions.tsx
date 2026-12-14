// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useEffect, useMemo, useState} from 'react';

import {Screens} from '@constants';
import BottomSheet from '@screens/bottom_sheet';

import EmojiAliases from './emoji_aliases';
import EmojiBar from './emoji_bar';
import {groupReactions, orderEmojiTabs} from './group_reactions';
import ReactorsList from './reactors_list';

import type ReactionModel from '@typings/database/models/servers/reaction';
import type {AvailableScreens} from '@typings/screens/navigation';

type Props = {
    initialEmoji: string;
    location: AvailableScreens;
    reactions?: ReactionModel[];
}

const Reactions = ({initialEmoji, location, reactions}: Props) => {
    const reactionsByName = useMemo(() => groupReactions(reactions), [reactions]);
    const [sortedReactions, setSortedReactions] = useState(() => Array.from(reactionsByName.keys()));
    const [index, setIndex] = useState(() => Math.max(0, sortedReactions.indexOf(initialEmoji)));
    const emojiAlias = sortedReactions[index];
    const reactors = useMemo(() => {
        const group = reactionsByName.get(emojiAlias);
        return group && Array.from(group.values());
    }, [emojiAlias, reactionsByName]);

    const renderContent = useCallback(() => {
        if (!reactors) {
            return null;
        }

        return (
            <>
                <EmojiBar
                    emojiSelected={emojiAlias}
                    reactionsByName={reactionsByName}
                    setIndex={setIndex}
                    sortedReactions={sortedReactions}
                />
                <EmojiAliases emoji={emojiAlias}/>
                <ReactorsList
                    key={emojiAlias}
                    location={location}
                    reactions={reactors}
                />
            </>
        );
    }, [emojiAlias, location, reactionsByName, reactors, sortedReactions]);

    useEffect(() => {
        // This helps keep the reactions in the same position at all times until unmounted
        setSortedReactions((prevSortedReactions) => {
            return orderEmojiTabs(reactionsByName, prevSortedReactions);
        });
    }, [reactionsByName]);

    return (
        <BottomSheet
            renderContent={renderContent}
            screen={Screens.REACTIONS}
            initialSnapIndex={1}
            snapPoints={[1, '50%', '80%']}
            testID='reactions'
        />
    );
};

export default Reactions;
