plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "com.cybersaathi.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.cybersaathi.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 4
        versionName = "0.5.0-rc.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    sourceSets.getByName("main").assets.srcDir("../../../packages/localisation/safety")

    val uploadStore = System.getenv("CS_UPLOAD_STORE")
    if (!uploadStore.isNullOrBlank()) {
        signingConfigs.create("upload") {
            storeFile = file(uploadStore)
            storePassword = requireNotNull(System.getenv("CS_STORE_PASSWORD"))
            keyAlias = requireNotNull(System.getenv("CS_KEY_ALIAS"))
            keyPassword = requireNotNull(System.getenv("CS_KEY_PASSWORD"))
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
        }
        create("beta") {
            initWith(getByName("debug"))
            isDebuggable = false
            applicationIdSuffix = ".beta"
            versionNameSuffix = "-internal-beta"
            matchingFallbacks += listOf("debug")
        }
        release {
            if (!uploadStore.isNullOrBlank()) signingConfig = signingConfigs.getByName("upload")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.androidx.biometric)
    implementation(libs.androidx.camera.core)
    implementation(libs.androidx.camera.camera2)
    implementation(libs.androidx.camera.lifecycle)
    implementation(libs.androidx.camera.view)
    implementation(libs.mlkit.barcode.scanning)
    implementation(libs.mlkit.text.recognition)
    implementation(libs.tesseract4android)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.serialization.json)

    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.test.ext.junit)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.ui.test.junit4)
    debugImplementation(libs.androidx.ui.test.manifest)
}
