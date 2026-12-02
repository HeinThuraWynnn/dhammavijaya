# Android beta handoff

Updated 2 December 2026 (Asia/Bangkok). This is an internal Expo Android beta, not a public release.

## Current APK

- File: `artifacts/Dhamma-Vijaya-1.0.0-beta.apk`
- Package/version: `org.dhammavijaya.mobile`, version `1.0.0` (Android version code `2`)
- Distribution: locally signed APK, installable by sideloading
- SHA-256: `128bae62c69c0baad15058671a8c033bf56add4ea537d674e7f9051b1ce48c08`

APK files are ignored by Git (`/artifacts/*.apk`); the APK is a local build artifact and is not included in repository commits.

## Included changes

- The native splash uses the Dhamma Vijaya emblem from `apps/web/site-assets/icon-192.png`, contained at 120 px on the `#FAF8F2` background. The Android adaptive launcher icon uses the supplied emblem artwork.
- Expo Android and account-entry screens use `react-native-safe-area-context`. The app now lays out around the status and navigation bar insets, including gesture navigation.
- Sitting and walking choices are outlined as separate selectable controls. The Burmese walking label is `စင်္ကြံတရား`; the English label is “Walking meditation.”
- `expo-updates` is configured with the EAS project, fingerprint runtime version and `beta` request header. At app startup, the app checks for an update, downloads an available update and reloads into it. If the update service is unavailable, the embedded app continues to open.

## OTA release status

The APK is wired to the EAS `beta` channel, but no new OTA bundle was published with this handoff. To deliver a JavaScript update, publish it to the matching project and channel after checking that its native runtime fingerprint is compatible. The previous attempt to upload an update bundle was rejected by automatic approval review because it would send project source to Expo. Until publishing is authorized and completed, newly installed APKs continue to use their embedded bundle.

Native changes (splash assets/configuration, new native dependencies, safe-area behavior, Android permissions or other native modules) require another APK build; OTA updates only replace compatible app bundles/assets.

## Verification recorded

- Expo typecheck and mobile lint passed after the final changes.
- `:app:assembleRelease` completed successfully; APK v2 signature verified.
- The APK installed on the Android emulator. The branded splash, practice screen, outlined walking selection and bottom tab placement above the gesture navigation area were visually checked.
- The emulator had no network access, so OTA download and reload could not be exercised. No production-device matrix or OAuth flow was checked as part of this beta build.

## Build configuration

`apps/mobile/app.json` owns the native splash, update URL, runtime policy and Android version code. `apps/mobile/eas.json` defines an internal APK on the `beta` channel. The generated `apps/mobile/android` directory is local build output and is ignored by Git.

The recorded APK was built locally with the installed Android SDK and Java 17 toolchain. Release minification was disabled in the generated local `android/gradle.properties` after the previous release build failed in R8 without a diagnostic. That generated-file workaround is not committed, so verify release minification behavior before relying on another clean local or hosted build.
