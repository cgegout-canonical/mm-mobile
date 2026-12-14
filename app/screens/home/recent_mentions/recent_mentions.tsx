// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useNetInfo} from '@react-native-community/netinfo';
import {useIsFocused} from '@react-navigation/native';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {ActivityIndicator, DeviceEventEmitter, FlatList, type ListRenderItemInfo, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {skip} from 'rxjs';

import {fetchRecentMentions} from '@actions/remote/search';
import ConversationSearchField from '@components/conversation_search_field';
import {Events, Screens} from '@constants';
import {Canonical, MAX_RECENT_MENTIONS} from '@constants/canonical';
import {PostConfigProvider} from '@context/post_config';
import {useServerUrl} from '@context/server';
import {CustomThemeProvider, useTheme} from '@context/theme';
import useAndroidHomeTabBackHandler from '@hooks/android_home_tab_back_handler';
import WebsocketManager from '@managers/websocket_manager';

import EmptyState from './components/empty';
import MentionRow from './components/mention_row';

import type PostModel from '@typings/database/models/servers/post';
import type UserModel from '@typings/database/models/servers/user';

type Props = {
    currentUser?: UserModel;
    mentions: PostModel[];
};

const styles = StyleSheet.create({
    screen: {backgroundColor: Canonical.background, flex: 1},
    heading: {alignItems: 'baseline', flexDirection: 'row', gap: 12, justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8},
    title: {color: Canonical.text, flexShrink: 1, fontFamily: 'Ubuntu', fontWeight: '700', fontSize: 24},
    limit: {color: Canonical.text, fontFamily: 'Ubuntu', fontSize: 16},
    content: {flexGrow: 1, paddingHorizontal: 16, paddingBottom: 16},
});

const keyExtractor = (post: PostModel) => post.id;

export default function RecentMentionsScreen({currentUser, mentions}: Props) {
    const {formatMessage} = useIntl();
    const serverUrl = useServerUrl();
    const userTheme = useTheme();
    const previewTheme = useMemo(() => ({
        ...userTheme,
        centerChannelBg: Canonical.background,
        centerChannelColor: Canonical.text,
        linkColor: Canonical.text,
        mentionHighlightBg: Canonical.background,
        mentionHighlightLink: Canonical.text,
        codeTheme: 'github',
    }), [userTheme]);
    const focused = useIsFocused();
    const net = useNetInfo();

    // A self-hosted server can be reachable on a LAN without internet access.
    const online = net.isConnected === true;
    const [refreshing, setRefreshing] = useState(false);
    const refresh = useRef<(() => void) | null>(null);
    const requestRefresh = useCallback(() => refresh.current?.(), []);
    useAndroidHomeTabBackHandler(Screens.MENTIONS);

    useEffect(() => {
        if (!focused || !online) {
            setRefreshing(false);
            return undefined;
        }
        let active = true;
        let running = false;
        let pending = false;
        const load = async () => {
            if (running) {
                pending = true;
                return;
            }
            running = true;
            setRefreshing(true);
            try {
                await fetchRecentMentions(serverUrl);
            } finally {
                running = false;
                if (active && pending) {
                    pending = false;
                    load();
                } else if (active) {
                    setRefreshing(false);
                }
            }
        };
        refresh.current = load;
        load();
        const sub = DeviceEventEmitter.addListener(Events.RECENT_MENTION_RECEIVED, (url: string) => {
            if (url === serverUrl) {
                load();
            }
        });

        // The initial socket state is already covered by the focus request.
        const socket = WebsocketManager.observeWebsocketState(serverUrl).pipe(skip(1)).subscribe((state) => {
            if (state === 'connected') {
                load();
            }
        });
        return () => {
            active = false;
            refresh.current = null;
            sub.remove();
            socket.unsubscribe();
        };
    }, [focused, online, serverUrl]);

    const renderItem = useCallback(({item}: ListRenderItemInfo<PostModel>) => (
        <MentionRow
            post={item}
            currentUser={currentUser}
        />
    ), [currentUser]);

    return (
        <SafeAreaView
            style={styles.screen}
            edges={['top', 'left', 'right']}
            testID='recent_mentions.screen'
        >
            <ConversationSearchField/>
            <View style={styles.heading}>
                <Text
                    accessibilityRole='header'
                    style={styles.title}
                >
                    {formatMessage({id: 'screen.mentions.title', defaultMessage: 'Recent Mentions'})}
                </Text>
                <Text style={styles.limit}>
                    {formatMessage({id: 'screen.mentions.latest', defaultMessage: 'Latest {count}'}, {count: MAX_RECENT_MENTIONS})}
                </Text>
            </View>
            <CustomThemeProvider theme={previewTheme}>
                <PostConfigProvider>
                    <FlatList
                        contentContainerStyle={styles.content}
                        data={mentions}
                        keyExtractor={keyExtractor}
                        ListEmptyComponent={refreshing ? <ActivityIndicator color={Canonical.orange}/> : <EmptyState/>}
                        onRefresh={online ? requestRefresh : undefined}
                        refreshing={refreshing && mentions.length > 0}
                        renderItem={renderItem}
                        testID='recent_mentions.post_list.flat_list'
                    />
                </PostConfigProvider>
            </CustomThemeProvider>
        </SafeAreaView>
    );
}
