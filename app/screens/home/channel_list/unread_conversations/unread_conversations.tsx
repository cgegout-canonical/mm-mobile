// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useNetInfo} from '@react-native-community/netinfo';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {DeviceEventEmitter, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {fetchDirectChannelsInfo, switchToChannelById} from '@actions/remote/channel';
import ConversationSearchField from '@components/conversation_search_field';
import {Events, Screens} from '@constants';
import {CanonicalPanel} from '@constants/canonical';
import {BOTTOM_TAB_HEIGHT, TABLET_SIDEBAR_WIDTH} from '@constants/view';
import {useServerUrl} from '@context/server';
import {CustomThemeProvider, useTheme} from '@context/theme';
import {useIsInitialSync} from '@hooks/is_initial_sync';
import PerformanceMetricsManager from '@managers/performance_metrics_manager';

import LoadChannelsError from '../categories_list/load_channels_error';

import ConversationRow from './conversation_row';

import type {Conversation, ConversationPanel} from './select';

const styles = StyleSheet.create({
    screen: {backgroundColor: CanonicalPanel.background, flex: 1},
    tablet: {maxWidth: TABLET_SIDEBAR_WIDTH},
    expandButton: {alignItems: 'center', justifyContent: 'center', minHeight: 48},
    expandLabel: {fontFamily: 'Ubuntu', fontSize: 16, color: CanonicalPanel.text},
});

type Props = {
    conversations: Conversation[];
    panel: ConversationPanel;
    isTablet: boolean;
    hasChannels: boolean;
    timezone: string;
    currentUserId?: string;
};
const extractKey = (row: Conversation) => row.channel.id;
const maintainPosition = {minIndexForVisible: 0};

export default function UnreadConversations({panel, conversations, currentUserId, timezone, isTablet, hasChannels}: Props) {
    const serverUrl = useServerUrl();
    const intl = useIntl();
    const insets = useSafeAreaInsets();
    const {isConnected} = useNetInfo();
    const isInitialSync = useIsInitialSync(serverUrl);
    const requested = useRef(new Set<string>());
    const [expanded, setExpanded] = useState(true);

    // Hydrate only missing DM names, once per channel while connected. The socket/database
    // remains the source of unread counts; reconnecting retries unresolved display names.
    useEffect(() => {
        if (isConnected === false) {
            requested.current.clear();
            return;
        }
        if (panel !== 'direct') {
            return;
        }
        const missing = conversations.filter((row) => !row.displayName && !requested.current.has(row.channel.id));
        if (missing.length) {
            for (const {channel} of missing) {
                requested.current.add(channel.id);
            }
            fetchDirectChannelsInfo(serverUrl, missing.map((row) => row.channel));
        }
    }, [conversations, isConnected, panel, serverUrl]);

    const theme = useTheme();
    const listTheme = useMemo(() => ({
        ...theme,
        centerChannelBg: CanonicalPanel.background,
        centerChannelColor: CanonicalPanel.text,
        sidebarBg: CanonicalPanel.background,
        sidebarText: CanonicalPanel.text,
        sidebarHeaderTextColor: CanonicalPanel.text,
    }), [theme]);
    const toggleList = useCallback(() => setExpanded((previous) => !previous), []);
    const listActionLabel = expanded ? intl.formatMessage({id: 'canonical.conversations.collapse', defaultMessage: 'Collapse conversations'}) :
        intl.formatMessage({id: 'canonical.conversations.expand', defaultMessage: 'Show conversations'});
    const open = useCallback((id: string) => {
        DeviceEventEmitter.emit(Events.ACTIVE_SCREEN, Screens.CHANNEL);
        PerformanceMetricsManager.startMetric('mobile_channel_switch');
        switchToChannelById(serverUrl, id);
    }, [serverUrl]);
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
            <ConversationSearchField
                dark={true}
                listAction={{label: listActionLabel, onPress: toggleList}}
            />
            <CustomThemeProvider theme={listTheme}>
                <FlatList
                    data={expanded ? conversations : []}
                    keyExtractor={extractKey}
                    renderItem={renderRow}
                    maintainVisibleContentPosition={maintainPosition}
                    contentContainerStyle={{paddingBottom: BOTTOM_TAB_HEIGHT + insets.bottom}}
                    testID='channel_list.scroll_view'
                    ListFooterComponent={!hasChannels && !isInitialSync && !conversations.length ? <LoadChannelsError/> : null}
                    ListHeaderComponent={expanded ? null : (
                        <Pressable
                            accessibilityRole='button'
                            style={styles.expandButton}
                            onPress={toggleList}
                        >
                            <Text style={styles.expandLabel}>{listActionLabel}</Text>
                        </Pressable>
                    )}
                />
            </CustomThemeProvider>
        </View>
    );
}
