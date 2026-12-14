# Keep class and member names stable for native and reflective consumers.
-dontobfuscate

# MainActivity restores this callback after default back navigation.
-keepclassmembers class com.facebook.react.ReactActivity {
    androidx.activity.OnBackPressedCallback mBackPressedCallback;
}

# The native default TurboModule manager references this Java type.
-keep class com.facebook.react.runtime.cxxreactpackage.CxxReactPackage { *; }

# Pdfium constructs links and throws these exceptions directly from JNI.
-keep class com.mattermost.pdfium.model.PdfLink { <init>(...); }
-keep class com.mattermost.pdfium.exceptions.* extends java.lang.Exception { <init>(...); }

-keepattributes InnerClasses

-keep class io.jsonwebtoken.** { *; }
-keepnames class io.jsonwebtoken.* { *; }
-keepnames interface io.jsonwebtoken.* { *; }
