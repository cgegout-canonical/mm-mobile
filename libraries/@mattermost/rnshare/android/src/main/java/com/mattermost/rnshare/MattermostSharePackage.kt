package com.mattermost.rnshare

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class MattermostSharePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    return if (name == MattermostShareImpl.NAME) {
      MattermostShareModule(reactContext)
    } else {
      null
    }
  }
  
  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
      MattermostShareImpl.NAME to ReactModuleInfo(
        name = MattermostShareImpl.NAME,
        className = MattermostShareImpl.NAME,
        canOverrideExistingModule = false,
        needsEagerInit = false,
        isCxxModule = false,
        isTurboModule = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
      )
    )
  }
}
