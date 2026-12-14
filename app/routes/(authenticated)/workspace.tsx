// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useManagedConfig} from '@mattermost/react-native-emm';
import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {Stack} from 'expo-router';
import React from 'react';
import {useIntl} from 'react-intl';
import {StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {of} from 'rxjs';
import {distinctUntilChanged, map, switchMap} from 'rxjs/operators';

import TeamSidebar from '@components/team_sidebar';
import {useIsTablet} from '@hooks/device';
import {queryAllMyChannelsForTeam} from '@queries/servers/channel';
import {observeCurrentTeamId} from '@queries/servers/system';
import {queryMyTeams} from '@queries/servers/team';
import {observeIsCRTEnabled} from '@queries/servers/thread';
import AdditionalTabletView from '@screens/home/channel_list/additional_tablet_view';
import CategoriesList from '@screens/home/channel_list/categories_list';
import Servers from '@screens/home/channel_list/servers';

import type {WithDatabaseArgs} from '@typings/database/database';

const styles = StyleSheet.create({
    workspace: {flex: 1, flexDirection: 'row'},
});

type Props = {
    hasChannels: boolean;
    moreThanOneTeam: boolean;
    isCRTEnabled: boolean;
};

function Workspace({hasChannels, moreThanOneTeam, isCRTEnabled}: Props) {
    const intl = useIntl();
    const isTablet = useIsTablet();
    const managedConfig = useManagedConfig<ManagedConfig>();
    const showServers = managedConfig?.allowOtherServers !== 'false';

    return (
        <SafeAreaView
            edges={['bottom', 'left', 'right']}
            style={styles.workspace}
        >
            <Stack.Screen options={{headerShown: true, title: intl.formatMessage({id: 'navigation.workspace', defaultMessage: 'Workspace'})}}/>
            {showServers && <Servers/>}
            <TeamSidebar
                iconPad={showServers}
                hasMoreThanOneTeam={moreThanOneTeam}
            />
            <CategoriesList
                iconPad={showServers && !moreThanOneTeam}
                hasChannels={hasChannels}
                isCRTEnabled={isCRTEnabled}
                moreThanOneTeam={moreThanOneTeam}
            />
            {isTablet && hasChannels && <AdditionalTabletView/>}
        </SafeAreaView>
    );
}

const observeWorkspace = withObservables([], ({database}: WithDatabaseArgs) => ({
    hasChannels: observeCurrentTeamId(database).pipe(
        switchMap((id) => (id ? queryAllMyChannelsForTeam(database, id).observeCount(false) : of(0))),
        map((count) => count > 0),
        distinctUntilChanged(),
    ),
    moreThanOneTeam: queryMyTeams(database).observeCount(false).pipe(map((count) => count > 1), distinctUntilChanged()),
    isCRTEnabled: observeIsCRTEnabled(database),
}));

export default withDatabase(observeWorkspace(Workspace));
