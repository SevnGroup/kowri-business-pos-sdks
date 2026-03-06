plugins {
    kotlin("multiplatform") version "1.9.20"
}

group = "app.kowri"
version = "1.0.0"

repositories {
    mavenCentral()
}

kotlin {
    jvm()
    js(IR) { browser() }
    iosX64()
    iosArm64()

    sourceSets {
        commonMain.dependencies {
            implementation("io.ktor:ktor-client-core:2.3.5")
            implementation("io.ktor:ktor-client-content-negotiation:2.3.5")
            implementation("io.ktor:ktor-serialization-kotlinx-json:2.3.5")
        }
        jvmMain.dependencies {
            implementation("io.ktor:ktor-client-okhttp:2.3.5")
        }
        jsMain.dependencies {
            implementation("io.ktor:ktor-client-js:2.3.5")
        }
        iosMain.dependencies {
            implementation("io.ktor:ktor-client-darwin:2.3.5")
        }
    }
}
