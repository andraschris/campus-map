plugins { id("com.android.application") }

val vCode = (project.findProperty("versionCode") as String?)?.toIntOrNull() ?: 1

android {
    namespace = "gr.campusmap.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "gr.campusmap.app"
        minSdk = 24
        targetSdk = 35
        versionCode = vCode
        versionName = "1.0.$vCode"
    }
    signingConfigs {
        // Κλειδί ΔΟΚΙΜΩΝ: ίδιο σε κάθε build ώστε οι ενημερώσεις να εγκαθίστανται πάνω στην προηγούμενη έκδοση.
        // Για διανομή εκτός ομάδας δοκιμών, μεταφέρετέ το σε GitHub Secrets.
        create("test") {
            storeFile = file("campus-test.jks")
            storePassword = "campusmap"
            keyAlias = "campusmap"
            keyPassword = "campusmap"
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("test")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
