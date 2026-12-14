// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useEffect, useRef} from 'react';

import {handleTeamChange} from '@actions/remote/team';
import DatabaseManager from '@database/manager';
import {getDefaultTeamId} from '@queries/servers/team';
import {logDebug} from '@utils/log';

export function useRecoverTeam(hasChannels: boolean, isTeamLoading: boolean, serverUrl: string) {
    const healedRef = useRef(false);
    useEffect(() => {
        if (hasChannels) {
            healedRef.current = false; // reset on recovery
            return;
        }
        if (isTeamLoading || healedRef.current) {
            return;
        }
        healedRef.current = true;
        (async () => {
            try {
                const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
                const defaultTeamId = await getDefaultTeamId(database);
                if (defaultTeamId) {
                    logDebug('Channel list: recovering missing current team', {serverUrl, defaultTeamId});
                    await handleTeamChange(serverUrl, defaultTeamId);
                }
            } catch (e) {
                logDebug('Channel list: team recovery failed', e);
                healedRef.current = false; // allow another attempt
            }
        })();
    }, [hasChannels, isTeamLoading, serverUrl]);
}
