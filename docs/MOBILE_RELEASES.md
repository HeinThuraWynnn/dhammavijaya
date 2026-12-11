# Mobile versions, OTA updates and forced upgrades

Updated 11 December 2026 (Asia/Bangkok).

## Version source

Mobile versions are tracked in Git with `cli.appVersionSource: local` in `apps/mobile/eas.json`:

- `apps/mobile/app.json` — user-visible version, Android `versionCode`, and iOS `buildNumber`.
- `apps/mobile/package.json` — workspace package version, kept at the same user-visible version.

Current version is `1.0.1`, Android code `3`, and iOS build `3`. Bump the app version for a user-visible release and increment the platform build numbers for each new native binary. JavaScript-only OTA updates do not need a build-number bump. The app uses Expo's fingerprint runtime policy so an OTA bundle only applies to a native runtime it supports.

## OTA channels

`beta` is used by the internal preview APK and iOS preview profile. `production` is reserved for store releases. The app checks for compatible updates on launch, downloads an available update, and reloads into it. Expo Update matches platform, runtime version, and channel; a native change still needs a new APK/IPA. [Expo's runtime compatibility guide](https://docs.expo.dev/eas-update/runtime-versions/) and [channel setup](https://docs.expo.dev/build/updates/) describe these rules.

From a clean, committed checkout, publish deliberately to one channel:

```sh
pnpm --filter @repo/mobile run update:beta --message "Describe the beta change"
pnpm --filter @repo/mobile run update:production --message "Describe the production change"
```

The first command is for internal testers. Use the production command only after the release has been reviewed. OTA publishing was not performed as part of this change.

To create a hosted, shareable internal APK with EAS:

```sh
pnpm --filter @repo/mobile run build:share-apk
```

This requires an authenticated Expo account and configured Android signing credentials. The local APK built for this handoff is separately documented in [Android beta](ANDROID_BETA.md).

## Forced native-version upgrade

Expo Update does not provide a built-in mandatory-update switch. This project adds a Worker policy endpoint and a non-dismissible app gate:

- `GET /api/v1/mobile/update-policy?platform=android` or `platform=ios` returns the platform's minimum app version, HTTPS download page, and localized message.
- If the installed app is below the minimum and an HTTPS URL is configured, the app blocks use until the user opens the upgrade link and installs a compatible binary.
- If the endpoint cannot be reached, or the download URL is blank, the app fails open. Offline practice remains available.

Configure these Worker variables in `wrangler.jsonc` or the Cloudflare dashboard:

- `MOBILE_MIN_VERSION_ANDROID`, `MOBILE_MIN_VERSION_IOS`
- `MOBILE_UPDATE_URL_ANDROID`, `MOBILE_UPDATE_URL_IOS`
- Optional `MOBILE_UPDATE_MESSAGE_MY`, `MOBILE_UPDATE_MESSAGE_EN`

Set the minimum version and a public HTTPS install page together, then deploy the Worker with `pnpm run deploy:worker`. The checked-in defaults have no download URL, so they do not block users. The endpoint code is prepared but has not been deployed to Cloudflare yet; Wrangler currently has no authenticated Cloudflare session in this workspace.

## Current delivery limits

- No OTA update has been published to Expo.
- The forced-update endpoint has not been deployed; configure a public download URL before enabling a force gate.
- The [local Android release APK](../artifacts/Dhamma-Vijaya-1.0.1-beta.apk) is signed with the machine's debug keystore for direct sideload sharing. Its certificate matches the previous beta APK, so existing beta installs can upgrade in place. It is not a Play Store artifact. Use a managed release keystore for a production distribution.
