// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {useIntl} from 'react-intl';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import CompassIcon from '@components/compass_icon';
import {Screens} from '@constants';
import {Canonical, CanonicalPanel} from '@constants/canonical';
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
    darkField: {backgroundColor: CanonicalPanel.field, borderColor: CanonicalPanel.border},
    darkLabel: {color: CanonicalPanel.text},
    label: {fontFamily: 'Ubuntu', fontSize: 16, color: Canonical.text, flexShrink: 1},
});

type Props = {
    dark?: boolean;
    listAction?: {label: string; onPress: () => void};
};

export default function ConversationSearchField({dark = false, listAction}: Props) {
    const theme = useTheme();
    const {formatMessage} = useIntl();
    const label = formatMessage({id: 'canonical.search.conversations', defaultMessage: 'Search people and channels'});
    const open = usePreventDoubleTap(() => navigateToScreen(Screens.FIND_CHANNELS, {theme}));

    return (
        <Pressable
            accessibilityLabel={label}
            accessibilityActions={listAction && [{name: 'toggleList', label: listAction.label}]}
            onAccessibilityAction={listAction && (({nativeEvent}) => {
                if (nativeEvent.actionName === 'toggleList') {
                    listAction.onPress();
                }
            })}
            accessibilityRole='button'
            onPress={open}
            style={styles.button}
            testID='canonical.search.button'
        >
            <View style={[styles.field, dark && styles.darkField]}>
                <CompassIcon
                    name='magnify'
                    size={23}
                    color={dark ? CanonicalPanel.text : Canonical.text}
                />
                <Text style={[styles.label, dark && styles.darkLabel]}>{label}</Text>
            </View>
        </Pressable>
    );
}
