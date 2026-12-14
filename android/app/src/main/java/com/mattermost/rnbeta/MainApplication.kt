package com.mattermost.rnbeta


import android.annotation.SuppressLint
import android.app.Application
import android.graphics.Typeface
import android.content.Context
import android.content.res.Configuration
import android.os.Bundle
import com.facebook.react.PackageList
import com.facebook.react.common.assets.ReactFontManager
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.common.ReleaseLevel
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.modules.network.OkHttpClientProvider
import com.mattermost.helpers.IntuneHelper
import com.mattermost.networkclient.RCTOkHttpClientFactory
import com.mattermost.networkclient.sessionattributes.SessionAttributes
import com.mattermost.rnshare.ShareWorker
import com.mattermost.rnshare.helpers.RealPathUtil
import com.mattermost.turbolog.TurboLog
import com.mattermost.turbolog.ConfigureOptions
import io.sentry.react.RNSentrySDK
import com.nozbe.watermelondb.jsi.WatermelonDBJSIPackage
import com.wix.reactnativenotifications.core.AppLaunchHelper
import com.wix.reactnativenotifications.core.AppLifecycleFacade
import com.wix.reactnativenotifications.core.JsIOHelper
import com.wix.reactnativenotifications.core.notification.INotificationsApplication
import com.wix.reactnativenotifications.core.notification.IPushNotification
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory
import expo.modules.image.okhttp.ExpoImageOkHttpClientGlideModule
import java.io.File

class MainApplication : Application(), ReactApplication, INotificationsApplication {

    override val reactHost: ReactHost by lazy {
        DefaultNewArchitectureEntryPoint.releaseLevel = try {
            ReleaseLevel.valueOf(BuildConfig.REACT_NATIVE_RELEASE_LEVEL.uppercase())
        } catch (e: IllegalArgumentException) {
            ReleaseLevel.STABLE
        }
        ExpoReactHostFactory.getDefaultReactHost(
            context = applicationContext,
            packageList = PackageList(this).packages.apply {
                add(WatermelonDBJSIPackage())
            },
            jsMainModulePath = "index",
            useDevSupport = BuildConfig.DEBUG && !BuildConfig.STANDALONE_DEBUG
        )
    }

    override fun onCreate() {
        super.onCreate()

        installTypography()

        // Initialize Sentry early for native crash reporting
        RNSentrySDK.init(this)

        // Delete any previous temp files created by the app
        val tempFolder = File(applicationContext.cacheDir, RealPathUtil.CACHE_DIR_NAME)
        RealPathUtil.deleteTempFiles(tempFolder)
        TurboLog.configure(options = ConfigureOptions(maximumNumberOfFiles = 5, logsDirectory = applicationContext.cacheDir.absolutePath + "/logs", logPrefix = applicationContext.packageName))

        TurboLog.i("ReactNative", "Cleaning temp cache " + tempFolder.absolutePath)

        IntuneHelper.initialize(this) { reactHost }

        // Tells React Native to use our RCTOkHttpClientFactory which builds an OKHttpClient
        // with a cookie jar defined in APIClientModule and an interceptor to intercept all
        // requests that originate from React Native's OKHttpClient
        OkHttpClientProvider.setOkHttpClientFactory(RCTOkHttpClientFactory())
        ExpoImageOkHttpClientGlideModule.okHttpClient = RCTOkHttpClientFactory().createNewNetworkModuleClient()

        // ShareWorker can run without React Native loaded, so ApiClientModuleImpl may never
        // initialize the session attributes engine.
        SessionAttributes.init(this)
        ShareWorker.getSessionAttributesHeader = SessionAttributes::getOutboundHeader

        loadReactNative(this)
        ApplicationLifecycleDispatcher.onApplicationCreate(this)
    }

    private fun installTypography() {
        val ubuntu = resources.getFont(R.font.ubuntu)
        val fonts = ReactFontManager.getInstance()
        fonts.addCustomFont("Ubuntu", ubuntu)
        // Older shared components and stored styles request these named faces.
        // Register each style so Android resolves them through the same variable family.
        val weights = mapOf(
            "OpenSans" to 400, "Open Sans" to 400, "Metropolis" to 400,
            "OpenSans-Light" to 300, "Metropolis-Light" to 300,
            "OpenSans-SemiBold" to 600, "Metropolis-SemiBold" to 600,
            "OpenSans-Bold" to 700, "OpenSans-Italic" to 400,
        )
        for ((face, weight) in weights) {
            for (style in Typeface.NORMAL..Typeface.BOLD_ITALIC) {
                val styledWeight = if ((style and Typeface.BOLD) != 0) maxOf(weight, 700) else weight
                val italic = face.endsWith("-Italic") || (style and Typeface.ITALIC) != 0
                fonts.setTypeface(face, style, Typeface.create(ubuntu, styledWeight, italic))
            }
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
    }

    override fun getPushNotification(
        context: Context?,
        bundle: Bundle?,
        defaultFacade: AppLifecycleFacade?,
        defaultAppLaunchHelper: AppLaunchHelper?
    ): IPushNotification {
        return CustomPushNotification(
            context!!,
            bundle!!,
            defaultFacade!!,
            defaultAppLaunchHelper!!,
            JsIOHelper()
        )
    }

    @SuppressLint("VisibleForTests")
    private fun runOnJSQueueThread(action: () -> Unit) {
        reactHost.currentReactContext?.runOnJSQueueThread {
            action()
        } ?: UiThreadUtil.runOnUiThread {
            reactHost.currentReactContext?.runOnJSQueueThread {
                action()
            }
        }
    }
}
