// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {useIntl} from 'react-intl';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import CompassIcon from '@components/compass_icon';
import {Screens} from '@constants';
import {Canonical} from '@constants/canonical';
import {useTheme} from '@context/theme';
import {usePreventDoubleTap} from '@hooks/utils';
import {navigateToScreen} from '@screens/navigation';

const styles = StyleSheet.create({
    button: {
        minHeight: 48,
        justifyContent: 'center',
        marginHorizontal: 16,
        marginVertical: 6,
    },
    field: {
        minHeight: 38,
        borderWidth: 1,
        borderColor: Canonical.grey,
        borderRadius: 3,
        backgroundColor: Canonical.background,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    label: {fontFamily: 'Ubuntu', fontSize: 16, color: Canonical.text, flexShrink: 1},
});

export default function ConversationSearchField() {
    const theme = useTheme();
    const {formatMessage} = useIntl();
    const label = formatMessage({id: 'canonical.search.conversations', defaultMessage: 'Search people and channels'});
    const open = usePreventDoubleTap(() => navigateToScreen(Screens.FIND_CHANNELS, {theme}));

    return (
        <Pressable
            accessibilityLabel={label}
            accessibilityRole='button'
            onPress={open}
            style={styles.button}
            testID='canonical.search.button'
        >
            <View style={styles.field}>
                <CompassIcon
                    name='magnify'
                    size={23}
                    color={Canonical.text}
                />
                <Text style={styles.label}>{label}</Text>
            </View>
        </Pressable>
    );
}
