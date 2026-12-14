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

# Logback looks up rolling filename and log layout converters by class name.
# Keep the file appender that TurboLog configures for release logging.
-keep class * extends ch.qos.logback.core.pattern.Converter { public <init>(); }
-keep class ch.qos.logback.core.rolling.RollingFileAppender { public <init>(); public void set*(...); }

-keepattributes InnerClasses

-keep class io.jsonwebtoken.** { *; }
-keepnames class io.jsonwebtoken.* { *; }
-keepnames interface io.jsonwebtoken.* { *; }
