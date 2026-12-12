plugins {
    id("com.android.application")
}

val appletConfigFile = rootProject.file("firebase-applet-config.json")
val appletOAuthClientId = if (appletConfigFile.isFile) {
    val appletConfig = groovy.json.JsonSlurper().parse(appletConfigFile) as? Map<*, *>
    appletConfig?.get("oAuthClientId") as? String ?: ""
} else {
    ""
}

val googleWebClientId = providers.gradleProperty("GOOGLE_WEB_CLIENT_ID")
    .orElse(providers.environmentVariable("GOOGLE_WEB_CLIENT_ID"))
    .orElse(appletOAuthClientId)

val releaseStoreFilePath = providers.gradleProperty("CRITICAL_RELEASE_STORE_FILE")
    .orElse(providers.environmentVariable("CRITICAL_RELEASE_STORE_FILE"))
    .orNull
val releaseStorePasswordValue = providers.gradleProperty("CRITICAL_RELEASE_STORE_PASSWORD")
    .orElse(providers.environmentVariable("CRITICAL_RELEASE_STORE_PASSWORD"))
    .orNull
val releaseKeyAliasValue = providers.gradleProperty("CRITICAL_RELEASE_KEY_ALIAS")
    .orElse(providers.environmentVariable("CRITICAL_RELEASE_KEY_ALIAS"))
    .orNull
val releaseKeyPasswordValue = providers.gradleProperty("CRITICAL_RELEASE_KEY_PASSWORD")
    .orElse(providers.environmentVariable("CRITICAL_RELEASE_KEY_PASSWORD"))
    .orNull
val releaseSigningConfigured = listOf(
    releaseStoreFilePath,
    releaseStorePasswordValue,
    releaseKeyAliasValue,
    releaseKeyPasswordValue,
).all { !it.isNullOrBlank() }

android {
    namespace = "com.aistudio.critical.tzmkpq"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.aistudio.critical.tzmkpq"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"

        val escapedClientId = googleWebClientId.get()
            .replace("\\", "\\\\")
            .replace("\"", "\\\"")
        buildConfigField("String", "GOOGLE_WEB_CLIENT_ID", "\"$escapedClientId\"")
    }

    buildFeatures {
        buildConfig = true
    }

    if (releaseSigningConfigured) {
        signingConfigs {
            create("release") {
                val keystore = file(releaseStoreFilePath!!)
                require(keystore.isFile) {
                    "CRITICAL_RELEASE_STORE_FILE must point to an existing protected keystore file."
                }
                storeFile = keystore
                storePassword = releaseStorePasswordValue
                keyAlias = releaseKeyAliasValue
                keyPassword = releaseKeyPasswordValue
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = false
            if (releaseSigningConfigured) {
                signingConfig = signingConfigs.getByName("release")
            } else {
                // Intentionally unsigned until all protected signing inputs are supplied.
                signingConfig = null
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

val syncWebAssets by tasks.registering(org.gradle.api.tasks.Sync::class) {
    val webDist = rootProject.layout.projectDirectory.dir("dist")
    from(webDist)
    into(layout.buildDirectory.dir("generated/web-assets"))
    doFirst {
        require(webDist.asFile.resolve("index.html").isFile) {
            "Web app build is missing. Run npm run build before assembling the Android app."
        }
    }
}

android.sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/web-assets"))

tasks.named("preBuild").configure {
    dependsOn(syncWebAssets)
}

dependencies {
    implementation("androidx.webkit:webkit:1.13.0")
    implementation("androidx.credentials:credentials:1.5.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.5.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
}
