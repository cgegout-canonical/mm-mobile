// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {AppState, type NativeEventSubscription} from 'react-native';

import {callsOnAppStateChange} from '@calls/state';
import {logDebug} from '@utils/log';

let appStateBlurListener: NativeEventSubscription | undefined;
let appStateFocusListener: NativeEventSubscription | undefined;

const initialize = () => {
    logDebug('CallsManager: Initializing');
    appStateBlurListener = AppState.addEventListener('blur', () => {
        callsOnAppStateChange('inactive');
    });
    appStateFocusListener = AppState.addEventListener('focus', () => {
        callsOnAppStateChange('active');
    });
};

const cleanup = () => {
    appStateBlurListener?.remove();
    appStateFocusListener?.remove();
};

export const CallsManager = {
    initialize,
    cleanup,
};
