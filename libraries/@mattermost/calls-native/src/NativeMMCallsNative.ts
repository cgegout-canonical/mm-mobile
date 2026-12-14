// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {type TurboModule, TurboModuleRegistry} from 'react-native';

// Configuration for the Android foreground-service notification that keeps
// the microphone alive during a call.
export type ForegroundNotificationConfig = Readonly<{
  channelId: string;
  channelName: string;
  channelDescription: string;
  title: string;
  text: string;
}>

// Audio route info emitted by onAudioRouteChanged and returned by getAudioRoute.
export type AudioDeviceType = 'SPEAKER_PHONE' | 'EARPIECE' | 'BLUETOOTH' | 'WIRED_HEADSET' | 'NONE';

export const AudioDevice = {
    Speakerphone: 'SPEAKER_PHONE' as AudioDeviceType,
    Earpiece: 'EARPIECE' as AudioDeviceType,
    Bluetooth: 'BLUETOOTH' as AudioDeviceType,
    WiredHeadset: 'WIRED_HEADSET' as AudioDeviceType,
    None: 'NONE' as AudioDeviceType,
};

export type AudioRoute = Readonly<{
  selectedAudioDevice: AudioDeviceType;
  availableAudioDeviceList: AudioDeviceType[];
}>

export interface Spec extends TurboModule {

    addListener: (eventType: string) => void;
    removeListeners: (count: number) => void;

    // JS → native: start/stop the Android foreground service that keeps the
    // microphone alive while the app is backgrounded.
    foregroundServiceStart: (config: ForegroundNotificationConfig) => void;
    foregroundServiceStop: () => void;

    // Audio session lifecycle.
    // Android: sets MODE_IN_COMMUNICATION + requests audio focus.
    startAudioSession: () => Promise<void>;

    // Audio session teardown.
    // Android: restores original audio mode, abandons focus, stops BT SCO.
    stopAudioSession: () => Promise<void>;

    // Select the output audio route.
    setAudioRoute: (route: AudioDeviceType) => Promise<void>;

    // Query the current output route and available devices.
    getAudioRoute: () => Promise<AudioRoute>;

    // Ringtone playback. seconds=0 loops indefinitely; seconds>0 auto-stops after that duration.
    // isRingback marks an outbound ringback (progress feedback for a call you placed) rather than an incoming ring. On Android that suppresses
    // the vibration and plays the tone on the voice-call stream so it follows the call's audio route.
    startRingtone: (name: string, seconds: number, isRingback: boolean) => Promise<void>;
    stopRingtone: () => Promise<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('MMCallsNative');
