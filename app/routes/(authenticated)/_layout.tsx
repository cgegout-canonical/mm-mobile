// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {PortalHost} from '@gorhom/portal';
import {getFocusedRouteNameFromRoute} from '@react-navigation/native';
import {Stack, Redirect} from 'expo-router';
import {useId, useMemo} from 'react';
import {View} from 'react-native';
import tinycolor from 'tinycolor2';

import GlobalClassificationBannerContainer, {GLOBAL_BANNER_PORTAL_HOST} from '@components/global_classification_banner';
import {Screens} from '@constants';
import {Canonical, CanonicalPanel} from '@constants/canonical';
import {useTheme} from '@context/theme';
import {withServerDatabase} from '@database/components';
import {useHasCredentials} from '@hooks/use_has_credentials';
import {makeStyleSheetFromTheme} from '@utils/theme';
import {typography} from '@utils/typography';

import type {NativeStackNavigationOptions} from '@react-navigation/native-stack';

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    safeAreaView: {
        flex: 1,
        backgroundColor: theme.centerChannelBg,
    },
    card: {
        backgroundColor: theme.centerChannelBg,
    },
}));

function AuthenticatedLayout() {
    const hasCredentials = useHasCredentials();
    const theme = useTheme();
    const styles = getStyleSheet(theme);

    // Two authenticated layouts can be mounted at once during a route transition, and
    // unmounting a PortalHost drops every portal registered under its name. Scoping the
    // name to this instance keeps the outgoing layout from clearing the incoming banner.
    const bannerHostName = `${GLOBAL_BANNER_PORTAL_HOST}-${useId()}`;

    const stackScreenOptions = useMemo<NativeStackNavigationOptions>(() => ({
        headerShown: false,
        animation: 'default',
        contentStyle: styles.card,
        headerBackButtonDisplayMode: 'minimal',
        headerBackButtonMenuEnabled: false,
        headerTitleStyle: {
            ...typography('Body', 300, 'SemiBold'),
        },
        headerTintColor: theme.sidebarHeaderTextColor,
    }), [styles, theme.sidebarHeaderTextColor]);

    if (hasCredentials === null) {
        return null; // Loading
    }

    // Redirect to unauthenticated if no credentials
    if (!hasCredentials) {
        return <Redirect href='/(unauthenticated)'/>;
    }

    return (
        <View style={styles.safeAreaView}>
            <GlobalClassificationBannerContainer hostName={bannerHostName}>
                <Stack screenOptions={stackScreenOptions}>
                    <Stack.Screen
                        name='(home)'
                        options={({route}) => {
                            const tab = getFocusedRouteNameFromRoute(route) ?? Screens.CHANNEL_LIST;
                            const isPanel = tab === Screens.CHANNEL_LIST || tab === Screens.CHANNELS || tab === 'index';
                            let background = theme.sidebarBg;
                            if (isPanel) {
                                background = CanonicalPanel.background;
                            } else if (tab === Screens.MENTIONS) {
                                background = Canonical.background;
                            }
                            return {
                                statusBarBackgroundColor: background,
                                statusBarStyle: tinycolor(background).isLight() ? 'dark' : 'light',
                            };
                        }}
                    />
                </Stack>
            </GlobalClassificationBannerContainer>
            <PortalHost name={bannerHostName}/>
        </View>
    );
}

// Apply withServerDatabase HOC to entire layout
// This wraps the Stack with DatabaseProvider + ServerProvider + ThemeProvider
// When server switches, the entire layout remounts with new database
export default withServerDatabase(AuthenticatedLayout);
