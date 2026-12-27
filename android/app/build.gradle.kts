import groovy.json.JsonSlurper
plugins { id("com.android.application") }
val fassung = (JsonSlurper().parse(rootDir.resolve("../browser/package.json")) as Map<*, *>)["version"] as String
val gecko = "162.0.20261218144139"
android {
    namespace = "app.pr01ect"
    compileSdk { version = release(37) { minorApiLevel = 2 } }
    defaultConfig {
        applicationId = "app.pr01ect"; minSdk = 26; targetSdk = 36; versionName = fassung; manifestPlaceholders["name"] = "pr01ect"
        versionCode = fassung.split(".").map { it.toInt() }.let { it[0] * 10000 + it[1] * 100 + it[2] }
        if (rootDir.resolve("llama/CMakeLists.txt").exists()) externalNativeBuild { cmake { arguments += listOf("-DCMAKE_BUILD_TYPE=Release", "-DBUILD_SHARED_LIBS=ON", "-DLLAMA_BUILD_COMMON=OFF", "-DLLAMA_BUILD_APP=OFF", "-DLLAMA_OPENSSL=OFF", "-DGGML_NATIVE=OFF", "-DGGML_BACKEND_DL=ON", "-DGGML_LLAMAFILE=OFF", "-DGGML_OPENMP=OFF") } }
        buildConfigField("boolean", "PROBE", "false"); buildConfigField("boolean", "MESSEN", "false"); buildConfigField("String", "GECKO", "\"${gecko.substringBeforeLast('.')}\"")
    }
    if (rootDir.resolve("llama/CMakeLists.txt").exists()) { ndkVersion = System.getenv("NDK") ?: "29.0.14206865"; externalNativeBuild { cmake { path("src/main/cpp/CMakeLists.txt"); version = "3.31.5" } } }
    buildFeatures { buildConfig = true }
    flavorDimensions += "abi"
    productFlavors {
        create("arm64") { dimension = "abi"; ndk { abiFilters += "arm64-v8a" }; if (rootDir.resolve("llama/CMakeLists.txt").exists()) externalNativeBuild { cmake { arguments += "-DGGML_CPU_ALL_VARIANTS=ON" } } }
        create("x64") { dimension = "abi"; ndk { abiFilters += "x86_64" } }
    }
    buildTypes {
        release { isMinifyEnabled = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "regeln.pro") }
        debug { applicationIdSuffix = "" }
        // Genau die veroeffentlichte Fassung, nur mit Zugang fuer die Pruefung
        create("probe") { initWith(getByName("release")); signingConfig = signingConfigs.getByName("debug"); matchingFallbacks += "release"; buildConfigField("boolean", "PROBE", "true"); buildConfigField("boolean", "MESSEN", "true") }
        // Zum Ausprobieren: eigene Kennung, installiert sich neben die richtige App und hat eigene Daten. Kein Pruefzugang
        create("neben") { initWith(getByName("release")); applicationIdSuffix = ".neben"; signingConfig = signingConfigs.getByName("debug"); matchingFallbacks += "release"; manifestPlaceholders["name"] = "pr01ect Test"; buildConfigField("boolean", "MESSEN", "true") }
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
