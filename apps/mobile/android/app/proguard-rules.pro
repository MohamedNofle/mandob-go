# Flutter / Android default keep rules.
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }
-dontwarn io.flutter.embedding.**

# image_picker / path_provider / sqflite are plugin-provided; keep their entry points.
-keep class com.image_picker.** { *; }
-keep class com.llf515.** { *; }