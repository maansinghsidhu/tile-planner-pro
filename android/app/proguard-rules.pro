# Keep Capacitor plugins and bridge classes intact under R8
-keep class app.tileplanner.pro.FlavorPlugins { *; }
-keep class app.tileplanner.pro.GoogleSignInPlugin { *; }
-keep class app.tileplanner.pro.MainActivity { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod <methods>;
}
-keepattributes *Annotation*
