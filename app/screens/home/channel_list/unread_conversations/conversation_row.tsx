// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {memo} from 'react';
import {useIntl} from 'react-intl';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import ChannelIcon from '@components/channel_icon';
import CompassIcon from '@components/compass_icon';
import {General} from '@constants';
import {Canonical, CanonicalPanel} from '@constants/canonical';
import {getUserIdFromChannelName} from '@utils/user';

import type {Conversation} from './select';

const styles = StyleSheet.create({
    row: {alignItems: 'center', flexDirection: 'row', minHeight: 48, paddingHorizontal: 16, paddingVertical: 3},
    icon: {alignItems: 'center', justifyContent: 'center', width: 32},
    name: {color: CanonicalPanel.text, flex: 1, fontFamily: 'Ubuntu', fontWeight: '700', fontSize: 17, marginHorizontal: 12},
    readName: {fontWeight: '400'},
    time: {color: CanonicalPanel.text, fontFamily: 'Ubuntu', fontSize: 15, fontVariant: ['tabular-nums']},
    indicator: {alignItems: 'center', justifyContent: 'center', marginLeft: 8, minWidth: 28},
    counter: {alignItems: 'center', backgroundColor: Canonical.orange, borderRadius: 20, justifyContent: 'center', minHeight: 24, minWidth: 24, paddingHorizontal: 4},
    counterText: {color: Canonical.background, fontFamily: 'Ubuntu', fontWeight: '700', fontSize: 15},
    dot: {backgroundColor: CanonicalPanel.text, borderRadius: 4, height: 8, width: 8},
});

type Props = Conversation & {onOpen: (id: string) => void; timezone: string; currentUserId?: string};

function ConversationRow({channel, displayName, name, shared, type, lastActivityAt, unread, mentionsCount, timezone, currentUserId, onOpen}: Props) {
    const intl = useIntl();
    const isDM = type === General.DM_CHANNEL;
    const isGM = type === General.GM_CHANNEL;
    let label = displayName || name;
    if (isDM && !displayName) {
        label = intl.formatMessage({id: 'channel_info.direct', defaultMessage: 'Direct message'});
    } else if (isGM && !displayName) {
        label = intl.formatMessage({id: 'canonical.home.group_message', defaultMessage: 'Group message'});
    }
    if (isDM && currentUserId && getUserIdFromChannelName(currentUserId, name) === currentUserId) {
        label = intl.formatMessage({id: 'channel_header.directchannel.you', defaultMessage: '{displayName} (you)'}, {displayName: label});
    }
    const activityTime = lastActivityAt ? intl.formatTime(lastActivityAt, {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: timezone || undefined}) : '';
    const notification = mentionsCount ? intl.formatMessage({id: 'canonical.home.personal_notifications', defaultMessage: '{count, plural, one {# personal notification} other {# personal notifications}}'}, {count: mentionsCount}) :
        (unread && intl.formatMessage({id: 'mobile.channel_list.unread', defaultMessage: 'Unread'}));

    return (
        <Pressable
            accessibilityLabel={[label, activityTime, notification].filter(Boolean).join(', ')}
            accessibilityRole='button'
            android_ripple={{color: CanonicalPanel.ripple}}
            onPress={() => onOpen(channel.id)}
            style={styles.row}
            testID={`canonical.home.row.${channel.id}`}
        >
            <View style={styles.icon}>
                {isGM ? (
                    <CompassIcon
                        name='account-multiple-outline'
                        color={CanonicalPanel.text}
                        size={26}
                    />
                ) : (
                    <ChannelIcon
                        isOnCenterBg={true}
                        isUnread={unread}
                        name={name}
                        shared={shared}
                        size={isDM ? 32 : 24}
                        color={CanonicalPanel.text}
                        type={type}
                    />
                )}
            </View>
            <Text
                numberOfLines={1}
                style={[styles.name, !unread && styles.readName]}
            >
                {label}
            </Text>
            <Text style={styles.time}>{activityTime}</Text>
            <View style={styles.indicator}>
                {mentionsCount > 0 ? (
                    <View style={styles.counter}>
                        <Text style={styles.counterText}>{mentionsCount}</Text>
                    </View>
                ) : unread && <View style={styles.dot}/>}
            </View>
        </Pressable>
    );
}

export default memo(ConversationRow);
