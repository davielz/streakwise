# Aturan ProGuard / R8 untuk Streakwise (release build)

# Pertahankan anotasi & refleksi plugin Capacitor
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.plugins.** { *; }
-keep class com.getcapacitor.community.database.sqlite.** { *; }

# SQLite / SQLCipher native bindings
-keep class net.zetetic.database.** { *; }
-keep class net.zetetic.database.sqlcipher.** { *; }
-keep class net.sqlcipher.** { *; }
-keepclasseswithmembernames class * {
    native <methods>;
}

# Plugin notifikasi lokal & receiver boot
-keep class com.capacitorjs.plugins.localnotifications.** { *; }

# Abaikan peringatan anotasi compile-time
-dontwarn com.google.errorprone.annotations.**
-dontwarn javax.annotation.**
