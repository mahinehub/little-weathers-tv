import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
}

// ---- client settings from android/gradle.properties (or -PNAME=value on the command line) ----
fun prop(name: String, default: String = ""): String =
    project.findProperty(name)?.toString()?.trim().takeUnless { it.isNullOrEmpty() } ?: default

val clientAppName = prop("CLIENT_APP_NAME", "Photo Story Archive")
val clientAppId = prop("CLIENT_APPLICATION_ID", "com.example.photostory")
val clientSaverLabel = prop("CLIENT_SCREENSAVER_LABEL", clientAppName)
val clientVersionCode = prop("CLIENT_VERSION_CODE", "1").toIntOrNull() ?: error("CLIENT_VERSION_CODE must be a whole number")
val clientVersionName = prop("CLIENT_VERSION_NAME", "1.0.0")
val clientUpdateUrl = prop("CLIENT_UPDATE_JSON_URL")

require(Regex("^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$").matches(clientAppId)) {
    "CLIENT_APPLICATION_ID '$clientAppId' is not a valid package id (lowercase, dots, e.g. com.client.name)"
}
require(clientUpdateUrl.isEmpty() || clientUpdateUrl.startsWith("https://")) { "CLIENT_UPDATE_JSON_URL must start with https://" }

// Android string resources need XML + apostrophe escaping
fun resText(s: String): String {
    val escaped = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        .replace("'", "\\'").replace("\"", "\\\"")
    return if (escaped.startsWith("@") || escaped.startsWith("?")) "\\" + escaped else escaped
}

val signingFile = rootProject.file("signing.properties")

android {
    namespace = "com.archive.tv"
    compileSdk = 35

    defaultConfig {
        applicationId = clientAppId
        minSdk = 26
        targetSdk = 35
        versionCode = clientVersionCode
        versionName = clientVersionName

        resValue("string", "app_name", resText(clientAppName))
        resValue("string", "screensaver_label", resText(clientSaverLabel))
        buildConfigField("String", "UPDATE_JSON_URL", "\"${clientUpdateUrl.replace("\"", "")}\"")
        buildConfigField("int", "CLIENT_VERSION_CODE", clientVersionCode.toString())
        // the install permission is only requested when an update URL is configured (otherwise a harmless duplicate)
        manifestPlaceholders["installPermission"] =
            if (clientUpdateUrl.isNotEmpty()) "android.permission.REQUEST_INSTALL_PACKAGES" else "android.permission.INTERNET"
    }

    buildFeatures { buildConfig = true }

    signingConfigs {
        if (signingFile.exists()) {
            create("release") {
                val p = Properties().apply { signingFile.inputStream().use { load(it) } }
                storeFile = file(p.getProperty("storeFile"))
                storePassword = p.getProperty("storePassword")
                keyAlias = p.getProperty("keyAlias")
                keyPassword = p.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // without android/signing.properties the release APK stays unsigned (not installable): sign it or use assembleDebug
            if (signingFile.exists()) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation(libs.androidx.webkit)
    implementation(libs.androidx.core.ktx)
}

// ---------------------------------------------------------------------------
// Web files -> assets/site. An ALLOW-LIST: only what the site needs is copied, so
// Reference/, _ref_300/, _moodboards/, CLAUDE.md, skills-lock.json and android/ can never end up in the APK.
// ---------------------------------------------------------------------------
val repoRoot: File = rootProject.projectDir.parentFile
val siteDir = layout.projectDirectory.dir("src/main/assets/site")
val webFiles = listOf("index.html", "content.js", "app.js", "style.css", "themes.css")
val webDirs = listOf("photos", "fonts") // optional: client photos, optional bundled .woff2 fonts

val syncSite by tasks.registering(Sync::class) {
    group = "client"
    description = "Copies the static site into android/app/src/main/assets/site (allow-list)."
    webFiles.forEach { from(File(repoRoot, it)) }
    webDirs.forEach { dir -> File(repoRoot, dir).takeIf { it.isDirectory }?.let { from(it) { into(dir) } } }
    into(siteDir)
}

val verifySite by tasks.registering {
    group = "client"
    description = "Fails the build if a required web file is missing or a forbidden path was copied."
    dependsOn(syncSite)
    doLast {
        val root = siteDir.asFile
        val missing = webFiles.filter { !File(root, it).isFile }
        if (missing.isNotEmpty()) throw GradleException("Missing web files in ${repoRoot.absolutePath}: $missing")
        // upload.html, functions/ and wrangler.toml are the client's admin dashboard + Cloudflare backend: never in the APK
        val forbidden = setOf(
            "Reference", "_ref_300", "_moodboards", "android", "CLAUDE.md", "skills-lock.json", "README-TV.md",
            "upload.html", "functions", "wrangler.toml", "scripts", ".pages-dist", ".dev.vars",
        )
        val bad = root.walkTopDown().filter { f ->
            f != root && f.relativeTo(root).invariantSeparatorsPath.split('/').any { it in forbidden }
        }.map { it.relativeTo(root).path }.toList()
        if (bad.isNotEmpty()) throw GradleException("Forbidden paths ended up in the APK assets: $bad")
    }
}

// TV banner (320x180) and app icon come from android/branding/, so a client swap is two image files
val brandingDir = layout.buildDirectory.dir("generated/branding/res")
val syncBranding by tasks.registering(Sync::class) {
    group = "client"
    description = "Copies android/branding/banner.png and icon.png into generated resources."
    from(rootProject.file("branding/banner.png")) { into("drawable-xhdpi"); rename { "banner.png" } }
    from(rootProject.file("branding/icon.png")) { into("drawable-xhdpi"); rename { "ic_launcher.png" } }
    into(brandingDir)
    doFirst {
        listOf("banner.png", "icon.png").forEach {
            if (!rootProject.file("branding/$it").isFile) throw GradleException("android/branding/$it is missing")
        }
    }
}
android.sourceSets.getByName("main").res.srcDir(brandingDir)

tasks.named("preBuild") { dependsOn(verifySite, syncBranding) }
