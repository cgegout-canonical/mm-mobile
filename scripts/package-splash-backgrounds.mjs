// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import fs from 'node:fs';
import path from 'node:path';

const [sourceRes, main] = process.argv.slice(2);
const assets = path.join(main, 'assets', 'splash');
fs.mkdirSync(assets, {recursive: true});

for (const appearance of ['light', 'night']) {
    const prefix = appearance === 'night' ? 'night-' : '';
    const densities = ['xxhdpi', 'xxxhdpi'];
    const images = densities.map((density) =>
        fs.readFileSync(path.join(sourceRes, `drawable-${prefix}${density}/splash_background.png`)),
    );
    const name = `background_${appearance}.png`;
    const alternateName = `background_${appearance}_xxxhdpi.png`;
    const shared = images[0].equals(images[1]);
    fs.writeFileSync(path.join(assets, name), images[0]);
    if (shared) {
        fs.rmSync(path.join(assets, alternateName), {force: true});
    } else {
        fs.writeFileSync(path.join(assets, alternateName), images[1]);
    }

    for (const density of densities) {
        const qualifier = prefix + density;
        const payload = density === 'xxxhdpi' && !shared ? alternateName : name;
        // A separate resource per source density keeps its TypedValue.density and places
        // the file lookup in the base APK alongside the asset when bundles are split.
        const id = `splash_background_${appearance}_${density}`;
        const values = path.join(main, 'res', `values-${qualifier}`);
        fs.mkdirSync(values, {recursive: true});
        fs.writeFileSync(path.join(values, 'splash_background.xml'), `<resources>
    <item type="drawable" name="splash_background">@drawable/${id}</item>
    <item type="drawable" name="${id}">assets/splash/${payload}</item>
</resources>
`);
        fs.rmSync(path.join(main, 'res', `drawable-${qualifier}/splash_background.png`), {force: true});
    }
}
