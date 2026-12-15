// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import React from 'react';
import {StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import ConnectionBanner from '@components/connection_banner';
import {Screens} from '@constants';
import {CanonicalPanel} from '@constants/canonical';
import useAndroidHomeTabBackHandler from '@hooks/android_home_tab_back_handler';
import {observeHasChannelsInCurrentTeam} from '@queries/servers/channel';
import {observeCurrentUserId} from '@queries/servers/system';
import UnreadConversations from '@screens/home/channel_list/unread_conversations';

import type {WithDatabaseArgs} from '@typings/database/database';

const styles = StyleSheet.create({
    screen: {backgroundColor: CanonicalPanel.background, flex: 1},
});

function ChannelsTab({currentUserId, hasChannels}: {currentUserId: string; hasChannels: boolean}) {
    useAndroidHomeTabBackHandler(Screens.CHANNELS);

    return (
        <SafeAreaView
            edges={['top', 'left', 'right']}
            style={styles.screen}
            testID='channels.screen'
        >
            <ConnectionBanner/>
            <UnreadConversations
                panel='channels'
                currentUserId={currentUserId}
                hasChannels={hasChannels}
                isTablet={false}
            />
        </SafeAreaView>
    );
}

export default withDatabase(withObservables([], ({database}: WithDatabaseArgs) => ({
    currentUserId: observeCurrentUserId(database),
    hasChannels: observeHasChannelsInCurrentTeam(database),
}))(ChannelsTab));
