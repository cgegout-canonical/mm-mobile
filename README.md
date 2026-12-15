# mm-mobile

<img src="assets/base/release/launcher.png" width="88" alt="Orange Ubuntu launcher icon with MM lettering">

mm-mobile is an independently maintained Android client for Mattermost, tailored for people working across Canonical teams and channels. It targets the ARM64 Samsung Galaxy S22 Ultra (SM-S908B/DS). The orange Ubuntu launcher icon carries a small “MM” mark so you can recognise the app on your phone.

## Why this fork exists

On a phone, a busy workspace can make a direct question hard to find and an older conversation hard to resume. This fork gives direct messages and joined channels their own destinations. Each brings conversations that need your attention to the top and keeps recent work close by. It connects to your existing Mattermost server with your usual account and permissions.

## Finding your conversations

| Destination | What you see |
| --- | --- |
| Direct Messages (speech bubbles) | One-to-one and group conversations with unread personal notifications, followed by up to 30 other recent conversations. |
| Channels (Ubuntu logo) | Joined channels with unread personal notifications, followed by up to 40 other recent joined channels. |
| Profile (your avatar) | Your presence, profile, settings, workspace switcher, search, recent mentions and saved messages. |

Each group is ordered by last activity, newest first. Personal notifications have an orange count and never consume a recent slot. The recent group includes read conversations. The dark panels use Ubuntu type, retain user avatars and presence, and update as messages arrive or read state changes. Use **Search people and channels** to find accessible conversations beyond the lists. **Profile → Recent Mentions** opens the latest 20 available mentions and lets you jump to the original message.

## Install on Android

1. Use an ARM64 Android device running Android 11 or later and a Mattermost server running 11.7.0 or later.
2. Download the standalone debug APK from [GitHub Releases](https://github.com/cgegout-canonical/mm-mobile/releases/latest). Open it on the phone and allow installation from the app you used to open the download if Android prompts.
3. Launch the app, enter your Mattermost server URL and sign in. Existing installations with the same package name and signing key can update in place. Android rejects an update signed with a different key.

The APK uses package ID `com.mattermost.rnbeta` and the repository’s development signing key. It includes its JavaScript bundle, so Metro is unnecessary. The client can display locally cached conversations offline and synchronises when connectivity returns. Background push delivery for a self-built client requires a matching push configuration. [Mattermost Push Notification Service](https://github.com/mattermost/mattermost-push-proxy)

## Build and test

Use Node.js 24.15, npm 11, JDK 17, Android SDK Platform 36, Build Tools 36.0.0, NDK 27.1.12297006 and CMake 3.22.1. Set `JAVA_HOME` and `ANDROID_HOME` to your JDK and SDK directories. Run these commands from the repository root.

```sh
npm ci
npm run check-test
cd android
NODE_ENV=production ./gradlew :app:assembleDebug -PstandaloneDebug=true
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

For interactive development, run `npm start` at the repository root, then `npm run android` in another terminal. The panel limits live in [app/constants/canonical.ts](app/constants/canonical.ts). The [conversation selector and its tests](app/screens/home/channel_list/unread_conversations/) define notification priority, ordering and recent limits.

## Project and licensing

This project builds on [Mattermost Mobile](https://github.com/mattermost/mattermost-mobile). Report fork-specific issues with the APK release, Android version and steps to reproduce. The code is licensed under Apache 2.0. See the [license](LICENSE.txt), [third-party notices](NOTICE.txt) and [contributor guide](AGENTS.md). Ubuntu and Canonical branding belongs to Canonical.
