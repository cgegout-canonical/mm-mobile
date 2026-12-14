package com.mattermost.rnutils

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class RNUtilsPackage : BaseReactPackage() {
    override fun createViewManagers(reactContext: ReactApplicationContext) = listOf(MentionPreviewManager())

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
        return if (name == RNUtilsModuleImpl.NAME) {
            RNUtilsModule(reactContext)
        } else {
            null
        }
    }

    override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
        mapOf(
                RNUtilsModuleImpl.NAME to ReactModuleInfo(
                    name = RNUtilsModuleImpl.NAME,
                    className = RNUtilsModuleImpl.NAME,
                    canOverrideExistingModule = false,
                    needsEagerInit = false,
                    isCxxModule = false,
                    isTurboModule = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
                )
        )
    }
}
