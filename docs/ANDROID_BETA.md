# Android beta handoff

Updated 11 December 2026 (Asia/Bangkok). This is a sideloadable internal beta build.

## Current APK

- File: [Dhamma-Vijaya-1.0.1-beta.apk](../artifacts/Dhamma-Vijaya-1.0.1-beta.apk)
- Package and version: `org.dhammavijaya.mobile`, version `1.0.1`, Android version code `3`
- Distribution: locally signed APK for direct installation
- SHA-256: `3355fd68d2d870a4b9745b2888a14cbdb5de13aedbf83d5168ca7022afc4037d`

APK files are ignored by Git at `/artifacts/*.apk`. The Git commit contains source and release documentation.

## Included changes

- Updated meditation preset sizing so Burmese one-hour, one-and-a-half-hour and two-hour labels fit on Android.
- Split the English Books navigation label onto a second line under Dhamma.
- Tracks the app version and native build numbers in `apps/mobile/app.json`.
- Configures Expo Updates for fingerprint runtime compatibility and the EAS `beta` channel.
- Adds a Worker mobile update-policy endpoint and a non-dismissible minimum-version screen. Set a platform minimum and public HTTPS download page before enabling it.
- Keeps the updated Journal, Merit, book and Dhamma UX available in the native app.

## OTA updates

The app checks for compatible beta updates when it launches, downloads them, and reloads into the update. Native changes require a new APK. No OTA update has been published in this handoff.

Publish a reviewed beta bundle with:

```sh
pnpm --filter @repo/mobile run update:beta --message "Describe the beta change"
```

The app is configured for the EAS `beta` channel. A production EAS profile uses its own `production` channel. Fingerprint runtime versions prevent JavaScript bundles from applying to incompatible native binaries. See [mobile release instructions](MOBILE_RELEASES.md).

## Force update

The app blocks use below the configured minimum only when the update-policy endpoint returns a public HTTPS URL. The default update URLs are blank, so the gate remains off. The endpoint has passed a Wrangler dry-run but is not deployed to Cloudflare. Wrangler has no authenticated Cloudflare session in this workspace.

Configure `MOBILE_MIN_VERSION_ANDROID` and `MOBILE_UPDATE_URL_ANDROID` in `wrangler.jsonc` or the Cloudflare Worker dashboard, then run `pnpm run deploy:worker` from an authenticated workspace.

## Verification

- Mobile TypeScript check and ESLint passed.
- Worker bundle and mobile update-policy variables passed `wrangler deploy --dry-run`.
- `:app:assembleRelease` completed successfully. APK v2 signature verification passed.
- The new APK certificate matches the previous beta certificate, so it upgrades an existing beta installation without removing its app data.
- The APK installed and launched on the Medium Phone Android emulator.
- iOS Release version `1.0.1 (3)` built and installed on Thomaz’s iPhone. The app launched successfully; Thomaz confirmed iOS is working.

The local release build uses the machine's Android debug signing identity and disables release minification for this build because the generated default R8 configuration previously failed without a diagnostic. This APK supports sideload sharing and is not a Play Store artifact.
