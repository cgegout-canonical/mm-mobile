// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/* eslint-disable no-process-env */
/* eslint-disable no-console */
const fs = require('fs');
const detoxConfig = JSON.parse(fs.readFileSync('../.detoxrc.json', 'utf8'));

// .detoxrc.json names a fixed AVD; CI boots the one create_android_emulator.sh made.
if (process.env.AVD_NAME) {
    detoxConfig.devices['android.emulator'].device = {avdName: process.env.AVD_NAME};
    console.log(`Pinned android.emulator to AVD ${process.env.AVD_NAME}`);
}

fs.writeFileSync('../.detoxrc.json', JSON.stringify(detoxConfig, null, 2));

console.log('Detox configuration generated successfully');
