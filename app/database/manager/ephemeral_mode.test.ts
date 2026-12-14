// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Use the real DatabaseManager (not the mock) to test ZPM wiring.
jest.unmock('@database/manager');

// Replace SQLiteAdapter with LokiJS so the real manager works in Jest.
jest.mock('@nozbe/watermelondb/adapters/sqlite', () => {
    const LokiJSAdapter = require('@nozbe/watermelondb/adapters/lokijs').default;
    return {
        __esModule: true,
        default: LokiJSAdapter,
    };
});

// Mock @queries/app/servers to break the circular dependency with @database/manager.
jest.mock('@queries/app/servers', () => ({
    getServer: jest.fn(),
}));

jest.mock('@helpers/database/upgrade', () => ({
    beforeUpgrade: jest.fn(),
}));

jest.mock('@init/credentials', () => ({
    removePreauthSecret: jest.fn(),
}));

import {Paths} from 'expo-file-system';

import DatabaseManager from '@database/manager';
import {getServer} from '@queries/app/servers';
import * as fileUtils from '@utils/file';
import {urlSafeBase64Encode} from '@utils/security';

import type ServersModel from '@typings/database/models/app/servers';

const serverUrl = 'https://zpm-test.example.com';

describe('DatabaseManager ZPM wiring', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('createServerDatabase deletes stale SQLite files when persistenceFlag is zero-persistence', async () => {
        jest.mocked(getServer).mockResolvedValue({persistenceFlag: 'zero-persistence'} as unknown as ServersModel);
        const deleteFile = jest.spyOn(fileUtils, 'deleteFile').mockImplementation(() => {});

        await DatabaseManager.createServerDatabase({
            config: {dbName: serverUrl, serverUrl},
        });

        const file = `${Paths.document.uri}/databases/${urlSafeBase64Encode(serverUrl)}.db`;
        expect(deleteFile.mock.calls.flat().sort()).toEqual([file, `${file}-journal`, `${file}-shm`, `${file}-wal`]);
    });

    it('createServerDatabase does not delete SQLite files when persistenceFlag is not set', async () => {
        jest.mocked(getServer).mockResolvedValue({persistenceFlag: ''} as unknown as ServersModel);
        const deleteFile = jest.spyOn(fileUtils, 'deleteFile').mockImplementation(() => {});

        await DatabaseManager.createServerDatabase({
            config: {dbName: serverUrl, serverUrl},
        });

        expect(deleteFile).not.toHaveBeenCalled();
    });

    it('createServerDatabase does not delete SQLite files when persistenceFlag is wiped', async () => {
        jest.mocked(getServer).mockResolvedValue({persistenceFlag: 'wiped'} as unknown as ServersModel);
        const deleteFile = jest.spyOn(fileUtils, 'deleteFile').mockImplementation(() => {});

        await DatabaseManager.createServerDatabase({
            config: {dbName: serverUrl, serverUrl},
        });

        expect(deleteFile).not.toHaveBeenCalled();
    });
});
