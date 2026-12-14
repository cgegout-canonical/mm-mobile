// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('packages identical branded backgrounds once and preserves distinct per-density artwork across rebuilds', () => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'splash-resources-'));
    const res = path.join(temp, 'input');
    const main = path.join(temp, 'main');
    const pack = () => execFileSync('node', [path.join(__dirname, 'package-splash-backgrounds.mjs'), res, main]);
    const readAsset = (name) => fs.readFileSync(path.join(main, 'assets', 'splash', name), 'utf8');
    const readValues = (qualifier) => fs.readFileSync(path.join(main, 'res', `values-${qualifier}/splash_background.xml`), 'utf8');
    try {
        for (const prefix of ['', 'night-']) {
            for (const density of ['xxhdpi', 'xxxhdpi']) {
                const folder = path.join(res, `drawable-${prefix}${density}`);
                fs.mkdirSync(folder, {recursive: true});
                fs.writeFileSync(path.join(folder, 'splash_background.png'), prefix || 'light');
            }
        }
        const custom = path.join(res, 'drawable-xxxhdpi', 'splash_background.png');
        fs.writeFileSync(custom, 'custom');
        pack();
        expect(readAsset('background_light_xxxhdpi.png')).toBe('custom');
        expect(readValues('xxxhdpi')).toContain('assets/splash/background_light_xxxhdpi.png');
        expect(readAsset('background_light.png')).toBe('light');
        expect(readValues('xxhdpi')).toContain('assets/splash/background_light.png');
        expect(readValues('night-xxhdpi')).toContain('assets/splash/background_night.png');
        expect(readValues('night-xxxhdpi')).toContain('assets/splash/background_night.png');

        fs.writeFileSync(custom, 'light');
        pack();
        expect(readValues('xxxhdpi')).toContain('assets/splash/background_light.png');
        expect(fs.readdirSync(path.join(main, 'assets', 'splash')).sort()).toEqual(['background_light.png', 'background_night.png']);
    } finally {
        fs.rmSync(temp, {recursive: true, force: true});
    }
});
