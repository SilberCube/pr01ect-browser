import groovy.json.JsonSlurper
plugins { id("com.android.application") }
val fassung = (JsonSlurper().parse(rootDir.resolve("../browser/package.json")) as Map<*, *>)["version"] as String
val gecko = "162.0.20261218144139"
android {
    namespace = "app.pr01ect"
    compileSdk { version = release(37) { minorApiLevel = 2 } }
    defaultConfig {
        applicationId = "app.pr01ect"; minSdk = 26; targetSdk = 36; versionName = fassung
        versionCode = fassung.split(".").map { it.toInt() }.let { it[0] * 10000 + it[1] * 100 + it[2] }
        buildConfigField("String", "GECKO", "\"${gecko.substringBeforeLast('.')}\"")
    }
    buildFeatures { buildConfig = true }
    flavorDimensions += "abi"
    productFlavors {
        create("arm64") { dimension = "abi"; ndk { abiFilters += "arm64-v8a" } }
        create("x64") { dimension = "abi"; ndk { abiFilters += "x86_64" } }
    }
    buildTypes {
        release { isMinifyEnabled = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "regeln.pro") }
        debug { applicationIdSuffix = "" }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    packaging { jniLibs { useLegacyPackaging = true }; resources { excludes += listOf("META-INF/*.kotlin_module", "META-INF/{AL2.0,LGPL2.1}") } }
    androidResources { noCompress += listOf("bin", "wasm") }
    lint { checkReleaseBuilds = false; abortOnError = false }
}
dependencies {
    "arm64Implementation"("org.mozilla.geckoview:geckoview-omni-arm64-v8a:$gecko")
    "x64Implementation"("org.mozilla.geckoview:geckoview-omni-x86_64:$gecko")
    implementation("androidx.sqlite:sqlite-bundled:2.7.1")
    implementation("androidx.core:core-ktx:1.20.0")
}
