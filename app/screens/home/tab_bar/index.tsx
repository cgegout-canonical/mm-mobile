// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {DeviceEventEmitter, Image, Pressable, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import {Events, Navigation, Screens} from '@constants';
import {Canonical, CanonicalPanel} from '@constants/canonical';
import {BOTTOM_TAB_HEIGHT, BOTTOM_TAB_ICON_SIZE} from '@constants/view';

import Account from './account';

import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';

const destinations = [
    {screen: Screens.CHANNEL_LIST, label: {id: 'navigation.home', defaultMessage: 'Home'}},
    {screen: Screens.CHANNELS, label: {id: 'canonical.home.channels', defaultMessage: 'Channels'}},
    {screen: Screens.ACCOUNT, label: {id: 'navigation.profile', defaultMessage: 'Profile'}},
];

const styles = StyleSheet.create({
    safeArea: {
        backgroundColor: CanonicalPanel.background,
    },
    bar: {
        flexDirection: 'row',
        borderTopColor: CanonicalPanel.separator,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    item: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: BOTTOM_TAB_HEIGHT,
        paddingVertical: 6,
    },
    indicator: {
        position: 'absolute',
        top: 0,
        width: '72%',
        height: 3,
        backgroundColor: Canonical.orange,
        borderBottomLeftRadius: 2,
        borderBottomRightRadius: 2,
    },
    icon: {
        width: BOTTOM_TAB_ICON_SIZE,
        height: BOTTOM_TAB_ICON_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    image: {
        width: '100%',
        height: '100%',
    },

    // The supplied PNG includes transparent padding around the two bubbles.
    directMessages: {
        transform: [{scale: 1.2}],
    },
    canonicalLogo: {
        borderRadius: 6,
    },

    // Clip the light outer pixels around the original rounded logo.
    canonicalImage: {
        transform: [{scale: 1.04}],
    },
});

export default function TabBar({state, descriptors, navigation}: BottomTabBarProps) {
    const intl = useIntl();
    const [visible, setVisible] = useState(true);
    const activeRoute = state.routes[state.index];

    useEffect(() => {
        const visibility = DeviceEventEmitter.addListener(Events.TAB_BAR_VISIBLE, setVisible);
        const home = DeviceEventEmitter.addListener(Navigation.NAVIGATION_HOME, () => {
            navigation.navigate(Screens.CHANNEL_LIST);
        });
        return () => {
            visibility.remove();
            home.remove();
        };
    }, [navigation]);

    const navigateToTab = useCallback(({screen, params}: {screen: string; params?: Record<string, unknown>}, fromBar = false) => {
        const index = state.routes.findIndex((route) => route.name === screen);
        const route = state.routes[index];
        if (!route) {
            return;
        }

        const event = navigation.emit({type: 'tabPress', target: route.key, canPreventDefault: true});
        if (fromBar) {
            DeviceEventEmitter.emit(Navigation.TAB_PRESSED);
        }
        if (!event.defaultPrevented && (!fromBar || index !== state.index)) {
            navigation.navigate({
                name: route.name,
                params: {direction: state.index < index ? 'right' : 'left', ...params},
                merge: false,
            });
        }
    }, [navigation, state.index, state.routes]);

    useEffect(() => {
        // Hidden routes such as Search and Saved remain addressable by other screens.
        const listener = DeviceEventEmitter.addListener(Navigation.NAVIGATE_TO_TAB, navigateToTab);
        return () => listener.remove();
    }, [navigateToTab]);

    if (!visible) {
        return null;
    }

    return (
        <SafeAreaView
            edges={['bottom', 'left', 'right']}
            style={styles.safeArea}
        >
            <View style={styles.bar}>
                {destinations.map(({screen, label}) => {
                    const route = state.routes.find((tab) => tab.name === screen);
                    if (!route) {
                        return null;
                    }
                    const selected = route.key === activeRoute.key;
                    const title = intl.formatMessage(label);
                    return (
                        <Pressable
                            key={route.key}
                            accessibilityRole='tab'
                            accessibilityLabel={title}
                            accessibilityState={{selected}}
                            android_ripple={{color: CanonicalPanel.ripple}}
                            onLongPress={() => navigation.emit({type: 'tabLongPress', target: route.key})}
                            onPress={() => navigateToTab({screen}, true)}
                            style={styles.item}
                            testID={descriptors[route.key].options.tabBarButtonTestID}
                        >
                            {selected &&
                            <View
                                style={styles.indicator}
                                testID='tab_bar.active_indicator'
                            />}
                            <View
                                style={[styles.icon, screen === Screens.CHANNELS && styles.canonicalLogo]}
                                testID={`tab_bar.${screen}.icon`}
                            >
                                {screen === Screens.CHANNEL_LIST &&
                                <Image
                                    accessible={false}
                                    resizeMode='contain'
                                    resizeMethod='resize'
                                    source={require('@assets/images/direct_messages.png')}
                                    style={[styles.image, styles.directMessages]}
                                />}
                                {screen === Screens.CHANNELS &&
                                <Image
                                    accessible={false}
                                    resizeMode='contain'
                                    source={require('@assets/images/canonical_nav_logo.png')}
                                    style={[styles.image, styles.canonicalImage]}
                                />}
                                {screen === Screens.ACCOUNT && <Account/>}
                            </View>
                        </Pressable>
                    );
                })}
            </View>
        </SafeAreaView>
    );
}
