plugins {
    id("com.android.application")
}

val googleWebClientId = providers.gradleProperty("GOOGLE_WEB_CLIENT_ID")
    .orElse(providers.environmentVariable("GOOGLE_WEB_CLIENT_ID"))
    .orElse("")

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

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = false
            // Release builds remain unsigned until a protected production signing key is configured.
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
