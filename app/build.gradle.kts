plugins {
    id("com.android.application")
}

android {
    namespace = "com.aistudio.critical.tzmkpq"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.aistudio.critical.tzmkpq"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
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
    into(layout.buildDirectory.dir("generated/web-assets/web"))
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
    // The existing CRITICAL React app is packaged as local web assets.
    // Keep native dependencies minimal until native integrations are introduced and tested.
}
