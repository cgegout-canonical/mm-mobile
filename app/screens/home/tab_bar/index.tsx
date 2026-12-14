// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {DeviceEventEmitter, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import CompassIcon from '@components/compass_icon';
import {Events, Navigation, Screens} from '@constants';
import {Canonical} from '@constants/canonical';
import {BOTTOM_TAB_HEIGHT, BOTTOM_TAB_ICON_SIZE} from '@constants/view';

import Account from './account';

import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';

const destinations = [
    {screen: Screens.CHANNEL_LIST, label: {id: 'navigation.home', defaultMessage: 'Home'}},
    {screen: Screens.MENTIONS, label: {id: 'screen.mentions.title', defaultMessage: 'Recent Mentions'}},
    {screen: Screens.ACCOUNT, label: {id: 'navigation.profile', defaultMessage: 'Profile'}},
];

const styles = StyleSheet.create({
    safeArea: {
        backgroundColor: Canonical.background,
    },
    bar: {
        flexDirection: 'row',
        borderTopColor: Canonical.grey,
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
    logo: {
        width: 36,
        height: 36,
    },
    label: {
        fontFamily: 'Ubuntu',
        fontSize: 14,
        fontWeight: '400',
        color: Canonical.text,
    },
    selectedLabel: {
        fontWeight: '700',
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
                            android_ripple={{color: '#EEEEEE'}}
                            onLongPress={() => navigation.emit({type: 'tabLongPress', target: route.key})}
                            onPress={() => navigateToTab({screen}, true)}
                            style={styles.item}
                            testID={descriptors[route.key].options.tabBarButtonTestID}
                        >
                            {selected && <View style={styles.indicator}/>}
                            {screen === Screens.CHANNEL_LIST &&
                            <CompassIcon
                                name='home-variant-outline'
                                size={BOTTOM_TAB_ICON_SIZE}
                                color={Canonical.text}
                            />}
                            {screen === Screens.MENTIONS &&
                            <Image
                                accessible={false}
                                resizeMode='contain'
                                source={require('@assets/images/canonical_nav_logo.png')}
                                style={styles.logo}
                            />}
                            {screen === Screens.ACCOUNT && <Account/>}
                            {screen !== Screens.MENTIONS &&
                            <Text style={[styles.label, selected && styles.selectedLabel]}>{title}</Text>}
                        </Pressable>
                    );
                })}
            </View>
        </SafeAreaView>
    );
}
