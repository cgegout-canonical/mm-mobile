// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.
/* eslint-disable no-await-in-loop, no-console */

import {execSync} from 'child_process';

import {apiAdminLoginClearingLockout} from '@support/admin_lockout';
import {System, User} from '@support/server_api';
import {drainPoolGuardViolations} from '@support/server_api/pool_guard';
import {applyServerBaseline} from '@support/server_baseline';
import {canMutateServer} from '@support/server_role';
import {siteOneUrl} from '@support/test_config';
import {disableSynchronization, enableSynchronization} from '@support/utils';

import {logError, logWarn} from '../../provision/log';

const BUNDLE_ID = 'com.mattermost.rnbeta';

// ─── Admin API login ─────────────────────────────────────────────────────────

async function loginAdmin(): Promise<void> {
    // 8 attempts with 3s*n backoff is 84s of sleeping on its own, and each attempt can
    // additionally spend the API client's whole retry budget. That overruns the 360s
    // beforeAll before the attempts are even used up, which reports as a bare Jest hook
    // timeout instead of "the server is not healthy". Bound the total instead.
    const HEALTH_MAX_ATTEMPTS = 8;
    const HEALTH_DEADLINE_MS = 150_000;
    const healthDeadlineAt = Date.now() + HEALTH_DEADLINE_MS;
    for (let healthAttempt = 1; healthAttempt <= HEALTH_MAX_ATTEMPTS; healthAttempt++) {
        try {
            await System.apiCheckSystemHealth(siteOneUrl);
            break;
        } catch (error) {
            const backoffMs = 3000 * healthAttempt;
            if (healthAttempt === HEALTH_MAX_ATTEMPTS || Date.now() + backoffMs >= healthDeadlineAt) {
                throw error;
            }
            console.warn(`⚠️ System health check attempt ${healthAttempt} failed, retrying...`);
            await new Promise((resolve) => setTimeout(resolve, backoffMs));
        }
    }

    const MAX_ATTEMPTS = 3;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        const {error: loginError} = await apiAdminLoginClearingLockout(siteOneUrl);
        if (loginError) {
            if (attempt === MAX_ATTEMPTS) {
                throw new Error(`Admin login failed after ${MAX_ATTEMPTS} attempts: ${JSON.stringify(loginError)}`);
            }
            console.warn(`⚠️ Admin login attempt ${attempt} failed, retrying...`);
            await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
            continue;
        }

        const {error: meError} = await User.apiGetMe(siteOneUrl);
        if (!meError) {
            console.info(`✅ Admin session verified on attempt ${attempt}`);
            return;
        }
        if (attempt === MAX_ATTEMPTS) {
            throw new Error(`Admin session not usable after ${MAX_ATTEMPTS} login attempts`);
        }
        console.warn(`⚠️ Session check failed on attempt ${attempt}, retrying...`);
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
}

function recoverAndroidDevice(): void {

    const commands = [
        'adb shell input keyevent KEYCODE_WAKEUP',
        'adb shell wm dismiss-keyguard',
        'adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS',
        'adb shell svc power stayon true',
    ];
    for (const command of commands) {
        try {
            execSync(command, {stdio: 'pipe', timeout: 5_000});
        } catch {
            // Best effort — an unavailable command must not mask the launch error.
        }
    }

    // Record what actually holds focus, so a repeat failure is diagnosable from the
    // job log instead of only from the Espresso view dump.
    try {
        const focus = execSync(
            "adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp'",
            {encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 5_000},
        );
        logWarn(`[recoverAndroidDevice] window focus: ${focus.replace(/\s+/g, ' ').trim().slice(0, 300)}`);
    } catch {
        logError('[recoverAndroidDevice] could not read window focus from dumpsys');
    }
}

// Android 13+ requires notification permission via adb.
async function grantAndroidNotificationPermission(): Promise<void> {
    try {
        execSync(`adb shell pm grant ${BUNDLE_ID} android.permission.POST_NOTIFICATIONS`, {stdio: 'pipe'});
    } catch {
        // API < 33 or already granted
    }
}

// ─── Global beforeAll ────────────────────────────────────────────────────────
// Runs before each test file.
// Responsibilities: launch app with clean state, admin login, plugin cleanup.

beforeAll(async () => {
    try {
        execSync(`adb shell am force-stop ${BUNDLE_ID}`, {stdio: 'pipe'});
    } catch { /* app may not be running */ }
    try {
        execSync(`adb shell pm clear ${BUNDLE_ID}`, {stdio: 'pipe'});
    } catch {
        // Package might not be installed yet on first run
    }

    try {
        execSync('adb shell settings put secure show_ime_with_hard_keyboard 0', {stdio: 'pipe'});
        execSync('adb shell settings put secure spell_checker_enabled 0', {stdio: 'pipe'});
        execSync('adb shell settings put secure auto_text_enabled 0', {stdio: 'pipe'});
    } catch {
        // Older AVDs may not support these — non-fatal.
    }

    const isFirstFile = !process.env.DETOX_SETUP_DONE;
    const launchArgs = {detoxDisableSynchronization: 'YES'};

    const APP_READY_TIMEOUT = 90_000;

    async function forceAndroidDataClear(): Promise<void> {
        try {
            // Stop the app process first so pm clear can safely wipe its data dir.
            execSync(`adb shell am force-stop ${BUNDLE_ID}`, {stdio: 'pipe'});
        } catch { /* app may not be running */ }
        try {
            execSync(`adb shell pm clear ${BUNDLE_ID}`, {stdio: 'pipe'});
            console.info('[forceAndroidDataClear] pm clear succeeded');
        } catch (e) {
            console.warn('[forceAndroidDataClear] pm clear failed:', String(e).slice(0, 200));
        }
    }

    async function ensureAndroidMetroReverse(): Promise<void> {
        try {
            execSync('adb reverse tcp:8081 tcp:8081', {stdio: 'pipe'});
            const reverseList = execSync('adb reverse --list', {encoding: 'utf8'});
            if (!reverseList.includes('tcp:8081')) {
                console.warn('[ensureAndroidMetroReverse] tcp:8081 reverse missing after setup');
            }
        } catch (e) {
            console.warn('[ensureAndroidMetroReverse] failed:', String(e).slice(0, 200));
        }
    }

    async function launchAndVerify(): Promise<void> {
        await grantAndroidNotificationPermission();
        await ensureAndroidMetroReverse();

        await device.launchApp({
            newInstance: true,
            launchArgs,
        });

        await disableSynchronization();

        const serverScreenEl = element(by.id('server.screen'));

        try {
            await waitFor(serverScreenEl).toExist().withTimeout(APP_READY_TIMEOUT);
        } catch {
            const channelListEl = element(by.id('channel_list.screen'));
            try {
                await waitFor(channelListEl).toExist().withTimeout(5_000);
                console.warn(
                    '[launchAndVerify] App launched in logged-in state (channel_list visible). ' +
                    'pm clear did not take effect. Retrying with force-stop + pm clear.',
                );
                await forceAndroidDataClear();

                await grantAndroidNotificationPermission();
                await ensureAndroidMetroReverse();
                await device.launchApp({newInstance: true, launchArgs});
                await waitFor(serverScreenEl).toExist().withTimeout(APP_READY_TIMEOUT);
            } catch {
                throw new Error(
                    `[launchAndVerify] Neither server.screen nor channel_list.screen appeared within ${APP_READY_TIMEOUT / 1000}s`,
                );
            }
        } finally {
            // Always re-enable synchronization so subsequent test operations
            // (tap, typeText, expect) re-enter the normal synchronized path.
            await enableSynchronization();
        }
    }

    if (isFirstFile) {
        process.env.DETOX_SETUP_DONE = 'true';
    }

    const MAX_LAUNCH_ATTEMPTS = 3;
    for (let attempt = 1; attempt <= MAX_LAUNCH_ATTEMPTS; attempt++) {
        try {
            await launchAndVerify();
            break;
        } catch (launchError) {
            console.warn(
                `⚠️ Launch attempt ${attempt}/${MAX_LAUNCH_ATTEMPTS} failed:`,
                String(launchError).slice(0, 300),
            );
            if (attempt === MAX_LAUNCH_ATTEMPTS) {
                throw launchError;
            }

            recoverAndroidDevice();
            await forceAndroidDataClear();
            await ensureAndroidMetroReverse();
            await new Promise((resolve) => setTimeout(resolve, 3000));
        }
    }

    console.info('✅ App launched');

    await loginAdmin();

    // In CI a SITE_1 that may run server-wide changes starts each spec from the baseline, so a revert a
    // previous spec missed does not leak into the next one.
    if (process.env.CI === 'true' && canMutateServer) {
        await applyServerBaseline(siteOneUrl);
    }
}, 360_000);

// API helpers return errors instead of throwing, so a blocked write would otherwise pass unnoticed.
afterAll(() => {
    const violations = drainPoolGuardViolations();
    if (violations.length) {
        throw new Error(`Server-wide writes to a shared server (on a Matterwick pool shard, move the spec to detox/e2e/server_mutation_specs.json):\n${violations.join('\n')}`);
    }
});
