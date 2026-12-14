// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import React, {useCallback} from 'react';
import {useIntl} from 'react-intl';
import {Pressable, requireNativeComponent, StyleSheet, Text, useWindowDimensions, View, type ViewProps} from 'react-native';

import {showPermalink} from '@actions/remote/permalink';
import Avatar from '@components/post_list/post/avatar/avatar';
import Message from '@components/post_list/post/body/message';
import {General, Screens} from '@constants';
import {Canonical} from '@constants/canonical';
import {usePostConfig} from '@context/post_config';
import {useServerUrl} from '@context/server';
import {useTheme} from '@context/theme';
import {observeChannel, observeIsChannelAutotranslated} from '@queries/servers/channel';
import {observePostAuthor} from '@queries/servers/post';
import {observeConfigBooleanValue} from '@queries/servers/system';
import {isBoRPost, isExpiredBoRPost} from '@utils/bor';
import {fromAutoResponder, postUserDisplayName} from '@utils/post';
import {getUserTimezone} from '@utils/user';

import type {WithDatabaseArgs} from '@typings/database/database';
import type ChannelModel from '@typings/database/models/servers/channel';
import type PostModel from '@typings/database/models/servers/post';
import type UserModel from '@typings/database/models/servers/user';

type OwnProps = {post: PostModel; currentUser?: UserModel};
type Props = OwnProps & {
    author?: UserModel;
    channel?: ChannelModel;
    isChannelAutotranslated: boolean;
    enablePostIconOverride: boolean;
};

const MentionPreview = requireNativeComponent<ViewProps & {handle?: string}>('MMMentionPreview');

const styles = StyleSheet.create({
    row: {borderBottomColor: Canonical.grey, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: 13, minHeight: 86, paddingVertical: 13},
    content: {flex: 1},
    header: {alignItems: 'baseline', flexDirection: 'row', gap: 8},
    author: {color: Canonical.text, flex: 1, fontFamily: 'Ubuntu', fontSize: 18, fontWeight: '700'},
    time: {color: Canonical.text, fontFamily: 'Ubuntu', fontSize: 14},
    channel: {color: Canonical.text, fontFamily: 'Ubuntu', fontSize: 15, marginBottom: 4},
    preview: {overflow: 'hidden'},
});

export function MentionRow({post, author, channel, currentUser, enablePostIconOverride, isChannelAutotranslated}: Props) {
    const {formatMessage, formatTime} = useIntl();
    const theme = useTheme();
    const serverUrl = useServerUrl();
    const config = usePostConfig();
    const {fontScale, width} = useWindowDimensions();
    const open = useCallback(() => showPermalink(serverUrl, '', post.id), [post.id, serverUrl]);
    if (!channel || post.deleteAt || isExpiredBoRPost(post)) {
        return null;
    }
    let conversation = channel.displayName;
    if (channel.type === General.DM_CHANNEL) {
        conversation = formatMessage({id: 'screen.mentions.direct', defaultMessage: 'Direct message'});
    } else if (channel.type === General.GM_CHANNEL) {
        conversation = formatMessage({id: 'screen.mentions.group', defaultMessage: 'Group message'});
    }

    return (
        <Pressable
            accessibilityRole='button'
            onPress={open}
            style={styles.row}
            testID={`recent_mentions.post_list.post.${post.id}`}
        >
            <View pointerEvents='none'>
                <Avatar
                    author={author}
                    enablePostIconOverride={enablePostIconOverride}
                    isAutoReponse={fromAutoResponder(post)}
                    size={43}
                    location={Screens.MENTIONS}
                    post={post}
                />
            </View>
            <View
                pointerEvents='none'
                style={styles.content}
            >
                <View style={styles.header}>
                    <Text
                        numberOfLines={1}
                        style={styles.author}
                    >
                        {postUserDisplayName(post, author, config.teammateNameDisplay, config.enablePostUsernameOverride)}
                    </Text>
                    <Text style={styles.time}>
                        {formatTime(post.createAt, {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: getUserTimezone(currentUser) || undefined})}
                    </Text>
                </View>
                <Text
                    numberOfLines={1}
                    style={styles.channel}
                >
                    {conversation}
                </Text>
                <MentionPreview
                    handle={currentUser && ('@' + currentUser.username)}
                    style={[styles.preview, {maxHeight: 52 * fontScale}]}
                >
                    {isBoRPost(post) || !post.message ? (
                        <Text style={styles.channel}>{formatMessage({id: 'mobile.burn_on_read.placeholder', defaultMessage: 'View message'})}</Text>
                    ) : (
                        <Message
                            currentUser={currentUser}
                            highlight={false}
                            isEdited={Boolean(post.editAt)}
                            isPendingOrFailed={false}
                            isReplyPost={false}
                            layoutWidth={width - 100}
                            location={Screens.MENTIONS}
                            post={post}
                            theme={theme}
                            isChannelAutotranslated={isChannelAutotranslated}
                        />
                    )}
                </MentionPreview>
            </View>
        </Pressable>
    );
}

const enhance = withObservables(['post'], ({database, post}: OwnProps & WithDatabaseArgs) => ({
    post: post.observe(),
    author: observePostAuthor(database, post),
    channel: observeChannel(database, post.channelId),
    enablePostIconOverride: observeConfigBooleanValue(database, 'EnablePostIconOverride'),
    isChannelAutotranslated: observeIsChannelAutotranslated(database, post.channelId),
}));

export default withDatabase(enhance(MentionRow));
