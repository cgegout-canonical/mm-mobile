# mm-mobile

An Android ARM64 fork of [Mattermost Mobile](https://github.com/mattermost/mattermost-mobile) for the Samsung Galaxy S22 Ultra (SM-S908B/DS).

- **Minimum Server versions:** Current ESR version (11.7.0+)
- **Supported Android versions:** 11.0+ on ARM64 (target device: Samsung Galaxy S22 Ultra SM-S908B/DS)

Mattermost is an open source Slack-alternative used by thousands of companies around the world in 21 languages. Learn more at [https://mattermost.com](https://mattermost.com).

You can download the upstream Android app from [Google Play Store](https://mattermost.com/mattermost-android-app/), or [build the APK yourself](https://developers.mattermost.com/contribute/mobile/build-your-own/).

See the [changelog](CHANGELOG.md) for upstream release history.

**Important:** If you self-compile the Mattermost Mobile apps you also need to deploy your own [Mattermost Push Notification Service](https://github.com/mattermost/mattermost-push-proxy/releases). 

## Build for the Galaxy S22 Ultra

Use Node.js 24.15 and npm 11. Install JDK 17 and configure the Android SDK path with `ANDROID_HOME`. From the repository root, run:

```sh
npm ci
cd android
./gradlew :app:assembleRelease
```

The standalone APK is `android/app/build/outputs/apk/release/app-release.apk`. Gradle uses the local debug key unless you configure a release signing key. To inspect the packaged ABIs, run `unzip -Z1 app/build/outputs/apk/release/app-release.apk | cut -d/ -f1,2 | sort -u | grep '^lib/'` from `android/`. The only native library directory should be `lib/arm64-v8a`.

For a debuggable APK that also runs offline without Metro, run
`./gradlew :app:assembleDebug -PstandaloneDebug=true` from `android/`.
Install `app/build/outputs/apk/debug/app-debug.apk` on an ARM64 Android device.
The regular debug build continues to use Metro for local development.

# How to Contribute

### Testing

To help with testing app updates before they're released, you can:

1. Sign up to be a beta tester
   - [Android](https://play.google.com/apps/testing/com.mattermost.rnbeta)
2. Install the `Mattermost Beta` app. New updates in the Beta app are released periodically. You will receive a notification when the new updates are available.
3. File any bugs you find by filing a [GitHub issue](https://github.com/mattermost/mattermost-mobile/issues) with:
   - Device information
   - Repro steps
   - Observed behavior (including screenshot / video when possible)
   - Expected behavior
4. (Optional) [Sign up for our team site](https://community.mattermost.com/signup_user_complete/?id=codoy5s743rq5mk18i7u5ksz7e&md=link&sbr=su)
   - Join the [Native Mobile Apps channel](https://community.mattermost.com/core/channels/native-mobile-apps) to see what's new and discuss feedback with other contributors and the core team
   
You can leave the Beta testing program at any time:
- On Android, [click this link](https://play.google.com/apps/testing/com.mattermost.rnbeta) while logged in with your Google Play email address used to opt-in for the Beta program, then click **Leave the program**. 

### Contribute Code 

1. Look in [GitHub issues](https://mattermost.com/pl/help-wanted-mattermost-mobile) for issues marked as [Help Wanted]
2. Comment to let people know you’re working on it
3. Follow [these instructions](https://developers.mattermost.com/contribute/mobile/developer-setup/) to set up your developer environment
4. Join the [Native Mobile Apps channel](https://community.mattermost.com/core/channels/native-mobile-apps) on our team site to ask questions



# Frequently Asked Questions

### How is data handled on mobile devices after a user account is deactivated?

App data is wiped from the device when a user logs out of the app. If the user is logged in when the account is deactivated, then within one minute the system logs the user out, and as a result all app data is wiped from the device.

### I need the code for the v1 version

You can still access it! We have moved the code from master to the [v1 branch](https://github.com/mattermost/mattermost-mobile/tree/v1). Be aware that we will not be providing any more v1 versions or updates in the public stores.

# Troubleshooting

### I keep getting a message "Cannot connect to the server. Please check your server URL and internet connection."

This sometimes appears when there is an issue with the SSL certificate configuration. 

To check that your SSL certificate is set up correctly, test the SSL certificate by visiting a site such as https://www.ssllabs.com/ssltest/index.html. If there’s an error about the missing chain or certificate path, there is likely an intermediate certificate missing that needs to be included.

Please note that the apps cannot connect to servers with self-signed certificates, consider using [Let's Encrypt](https://docs.mattermost.com/install/config-ssl-http2-nginx.html) instead. 

### I see a “Connecting…” bar that does not go away

If your app is working properly, you should see a grey “Connecting…” bar that clears or says “Connected” after the app reconnects. 

If you are seeing this message all the time, and your internet connection seems fine: 

Ask your server administrator if the server uses NGINX or another webserver as a reverse proxy. If so, they should check that it is configured correctly for [supporting the websocket connection for APIv4 endpoints](https://docs.mattermost.com/install/install-ubuntu-1604.html#configuring-nginx-as-a-proxy-for-mattermost-server). 
