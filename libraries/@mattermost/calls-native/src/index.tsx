// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {NativeEventEmitter, NativeModules, type EmitterSubscription} from 'react-native';

import {
    AudioDevice,
    type AudioDeviceType,
    type AudioRoute,
    type ForegroundNotificationConfig,
    type Spec,
} from './NativeMMCallsNative';

const LINKING_ERROR =
  'The package \'@mattermost/calls-native\' doesn\'t seem to be linked. Make sure: \n\n' +
  '- You rebuilt the app after installing the package\n' +
  '- You are not using Expo Go\n';

// @ts-expect-error global
const isTurboModuleEnabled = global.__turboModuleProxy != null;

const CallsNativeModule: Spec = isTurboModuleEnabled ? require('./NativeMMCallsNative').default : NativeModules.MMCallsNative;

const CallsNative = CallsNativeModule || new Proxy(
    {},
    {
        get() {
            throw new Error(LINKING_ERROR);
        },
    },
);

type CallsNativeSpec = Spec & {
    onAudioRouteChanged: (listener: (event: AudioRoute) => void) => EmitterSubscription;
};

const emitter = new NativeEventEmitter(CallsNative as Spec);

export {AudioDevice};
export type {
    AudioRoute,
    AudioDeviceType,
    CallsNativeSpec,
    ForegroundNotificationConfig,
};

const CallsNativeWithEvents: CallsNativeSpec = Object.assign(CallsNative as Spec, {
    onAudioRouteChanged: (listener: (event: AudioRoute) => void) =>
        emitter.addListener('AudioRouteChanged', listener),
});

export default CallsNativeWithEvents;
