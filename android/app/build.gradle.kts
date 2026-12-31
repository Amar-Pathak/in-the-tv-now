plugins { id("com.android.application") }

// All three apps share one version, and only I have the keys a release is signed with. Without them
// everything still builds, just not a release.
val release = groovy.json.JsonSlurper().parse(file("../../windows/app/package.json")) as Map<*, *>
val number = release["version"] as String
val keys =
    File(System.getenv("DOG_KEYS") ?: "${System.getProperty("user.home")}/In the TV now keys")

// The dogs, their drawings and the screens are the same files the PC app uses.
val pages = layout.buildDirectory.dir("pages")
val copyPages =
    tasks.register<Sync>("copyPages") {
        into(pages)
        from("../../dog") { into("dog") }
        from("../../art") {
            into("art")
            exclude("**/*.md", "icon/**")
        }
        from("../../windows/app/ui") {
            into("ui")
            include("*.js", "dogs.css", "setup.css", "fonts/**", "sounds/*.wav")
        }
        from("../../windows/app") { include("release.json") }
        from("src/main/phone") { into("phone") }
    }

android {
    namespace = "com.amarpathak.tvdog"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.amarpathak.tvdog"
        minSdk = 23 // TVs stay on old Android versions for years
        targetSdk = 36
        versionCode = number.split(".").fold(0) { n, part -> n * 1000 + part.toInt() }
        versionName = number
    }
    signingConfigs["debug"].enableV1Signing = true // the only signature Android 6 can read
    if (File(keys, "android.p12").exists()) {
        val secret =
            File(keys, "android.properties")
                .readLines()
                .first { it.startsWith("password=") }
                .substringAfter("=")
        signingConfigs.create("release") {
            storeFile = File(keys, "android.p12")
            storePassword = secret
            keyAlias = "dog"
            keyPassword = secret
            enableV1Signing = true
        }
        buildTypes["release"].signingConfig = signingConfigs["release"]
    }
    sourceSets["main"].assets.srcDir(pages.get().asFile)
}

tasks.named("preBuild") { dependsOn(copyPages) }
