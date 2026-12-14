// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useNetInfo} from '@react-native-community/netinfo';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {DeviceEventEmitter, Pressable, SectionList, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {fetchDirectChannelsInfo, switchToChannelById} from '@actions/remote/channel';
import CompassIcon from '@components/compass_icon';
import ConversationSearchField from '@components/conversation_search_field';
import {Events, Screens} from '@constants';
import {Canonical} from '@constants/canonical';
import {BOTTOM_TAB_HEIGHT, TABLET_SIDEBAR_WIDTH} from '@constants/view';
import {useServerUrl} from '@context/server';
import {useIsInitialSync} from '@hooks/is_initial_sync';
import {useTeamsLoading} from '@hooks/teams_loading';
import PerformanceMetricsManager from '@managers/performance_metrics_manager';

import LoadChannelsError from '../categories_list/load_channels_error';
import {useRecoverTeam} from '../use_recover_team';

import ConversationRow from './conversation_row';

import type {Conversation, selectUnreadConversations} from './select';

const styles = StyleSheet.create({
    screen: {backgroundColor: Canonical.background, flex: 1},
    tablet: {maxWidth: TABLET_SIDEBAR_WIDTH},
    list: {paddingHorizontal: 16},
    heading: {alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 52},
    channelsHeading: {borderTopColor: Canonical.grey, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 12},
    headingText: {color: Canonical.text, flexShrink: 1, fontFamily: 'Ubuntu', fontWeight: '700', fontSize: 23},
});

type SectionKey = 'direct' | 'channels';
type Props = {
    conversations: ReturnType<typeof selectUnreadConversations>;
    isTablet: boolean;
    hasChannels: boolean;
    timezone: string;
    currentUserId?: string;
};
const extractKey = (row: Conversation) => row.channel.id;
const maintainPosition = {minIndexForVisible: 0};

export default function UnreadConversations({conversations, currentUserId, timezone, isTablet, hasChannels}: Props) {
    const serverUrl = useServerUrl();
    const intl = useIntl();
    const insets = useSafeAreaInsets();
    const {isConnected} = useNetInfo();
    const isInitialSync = useIsInitialSync(serverUrl);
    const isTeamLoading = useTeamsLoading(serverUrl);
    useRecoverTeam(hasChannels, isTeamLoading, serverUrl);
    const requested = useRef(new Set<string>());
    const [expanded, setExpanded] = useState({direct: true, channels: true});

    // Hydrate only missing DM names, once per channel while connected. The socket/database
    // remains the source of unread counts; reconnecting retries unresolved display names.
    useEffect(() => {
        if (isConnected === false) {
            requested.current.clear();
            return;
        }
        const missing = conversations.direct.filter((row) => !row.displayName && !requested.current.has(row.channel.id));
        if (missing.length) {
            for (const {channel} of missing) {
                requested.current.add(channel.id);
            }
            fetchDirectChannelsInfo(serverUrl, missing.map((row) => row.channel));
        }
    }, [conversations.direct, isConnected, serverUrl]);

    const sections = useMemo(() => [
        {key: 'direct' as const, title: intl.formatMessage({id: 'canonical.home.direct_messages', defaultMessage: 'Direct messages'}), data: expanded.direct ? conversations.direct : []},
        {key: 'channels' as const, title: intl.formatMessage({id: 'canonical.home.channels', defaultMessage: 'Channels'}), data: expanded.channels ? conversations.channels : []},
    ], [conversations, expanded, intl]);
    const open = useCallback((id: string) => {
        DeviceEventEmitter.emit(Events.ACTIVE_SCREEN, Screens.CHANNEL);
        PerformanceMetricsManager.startMetric('mobile_channel_switch');
        switchToChannelById(serverUrl, id);
    }, [serverUrl]);
    const toggle = useCallback((key: SectionKey) => {
        setExpanded((previous) => ({...previous, [key]: !previous[key]}));
    }, []);
    const renderRow = useCallback(({item}: {item: Conversation}) => (
        <ConversationRow
            {...item}
            currentUserId={currentUserId}
            timezone={timezone}
            onOpen={open}
        />
    ), [currentUserId, open, timezone]);

    return (
        <View style={[styles.screen, isTablet && styles.tablet]}>
            <ConversationSearchField/>
            <SectionList
                sections={sections}
                keyExtractor={extractKey}
                renderItem={renderRow}
                stickySectionHeadersEnabled={false}
                maintainVisibleContentPosition={maintainPosition}
                contentContainerStyle={[styles.list, {paddingBottom: BOTTOM_TAB_HEIGHT + insets.bottom}]}
                testID='channel_list.scroll_view'
                ListFooterComponent={!hasChannels && !isInitialSync && !conversations.direct.length && !conversations.channels.length ? <LoadChannelsError/> : null}
                renderSectionHeader={({section}) => (
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={section.title}
                        accessibilityState={{expanded: expanded[section.key]}}
                        style={[styles.heading, section.key === 'channels' && styles.channelsHeading]}
                        onPress={() => toggle(section.key)}
                    >
                        <Text style={styles.headingText}>{section.title}</Text>
                        <CompassIcon
                            name={expanded[section.key] ? 'chevron-down' : 'chevron-right'}
                            size={24}
                            color={Canonical.text}
                        />
                    </Pressable>
                )}
            />
        </View>
    );
}
