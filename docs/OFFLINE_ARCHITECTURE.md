# Dhamma Vijaya offline architecture

Updated 2 December 2026 (Asia/Bangkok). This document records the first implementation phase and its limits.

## Current behavior and gaps

- Expo practice, Merit, and guest/account records are held in SQLite. Account records use account-specific keys; SecureStore holds the bearer token. These paths do not require a network once the app enters the practice screen.
- Startup waits for a remote session check before entering the app. An unavailable check was previously indistinguishable from expiration. The mobile entry now retains a locally cached account label and enters the same account-scoped local store if connectivity is unavailable. This is not authorization for server resources; protected requests still require server verification.
- Book and talk catalogs are fetched on opening the app and cached in SQLite. A failed request falls back to the last snapshot. Books are published-only on the Worker; local preview entries are not exposed remotely.
- The native book shelf now has local-download records in SQLite and persistent document files, progress, cancellation, retry, removal, integrity checking, and an offline-only filter. Downloads are offered only when the catalog explicitly marks a published item as cleared for offline use.
- The current PDF.js HTML reader was previously using a CDN for both scripts. The mobile bundle now packages the PDF.js runtime and worker as local `.pdfjs` assets for the WebView. Reader position remains keyed by URL in WebView localStorage, including local-file URLs.
- Connectivity status is centralized in `apps/mobile/connectivity.ts`. NetInfo provides device/reachability state; an explicit bounded HEAD probe distinguishes an available Internet connection from an unavailable API. App UI reports status only in non-meditation sections.
- Expo Updates already checks opportunistically and catches failures; it does not block app entry.

## Content audit

The source inventory says no book has been cleared for publication. The repository contains 55 numbered PDFs plus one EPUB. The numbered PDFs range from about 1.1 MB to 133 MB; several exceed 20 MB, and the starter budget cannot be met by choosing based on size alone. No PDF is bundled. Migration `0008_offline_book_metadata.sql` adds offline eligibility, starter designation, file size, content version, SHA-256, and clearance fields, all defaulting to no distribution permission. Local and Worker catalog rows expose the metadata. Editors must record specific distribution clearance and integrity metadata before enabling downloads.

## Proposed rollout

1. **Foundation (implemented in this phase):** cached account recovery without granting server authorization; connectivity service; explicit catalog metadata and safe default; persistent per-device download registry and file manager; local PDF.js runtime dependency; offline shelf controls.
2. **Editorial readiness:** select 3–5 works only after written item/version/language offline distribution clearance; record checksums and size; mark a versioned starter manifest; verify size budget against actual bytes. Until then, the first-launch offline library can only contain no book files.
3. **Reader hardening:** test PDF.js local URI behavior on current Android and iOS builds, add locally bundled worker/font payload assets, bound canvas/backing store for very large pages, and test interrupted downloads and low storage.
4. **Studio workflow:** add validated admin fields and evidence review for offline permission, starter designation, file size/version/hash, and clearance. Require approval before public migration or publishing changes.
5. **Release acceptance:** test the QA matrix on both platforms and capture device evidence; do not treat simulator evidence as physical-device acceptance.

## Known boundaries

- Cross-device sync is not implemented. Device-local practice remains authoritative.
- Guest and signed-in records remain isolated. Book downloads are public-content files and do not contain private user records.
- NetInfo is a native dependency and requires a development/standalone build for native behavior; Expo Go support is documented for SDK 58.
- Automatic Wi-Fi-only downloads are not enabled. All downloads are user initiated.
- The download manager currently retries from the beginning after interruption. The Expo API offers pause/resume state, but persistent transfer restoration across app termination needs additional lifecycle work and device testing.
- The admin UI does not yet expose or validate the new clearance metadata. Defaults prevent accidental offline distribution, but editorial approval controls remain a backend/studio follow-up.
- Local PDF.js script imports are configured, but the generated local-file URLs must be verified in the actual WebView on Android and iOS. The PDF.js worker, CMaps, and standard fonts must all be packaged and tested together before claiming complete offline reader acceptance.
- The network/install environment prevented a full dependency installation and consequently typecheck, lint, export, native build, and device checks could not be completed in this phase.

## Backend/API contract

The book record adds `offline_download_allowed`, `starter_library`, `file_size_bytes`, `content_version`, `sha256`, and `distribution_clearance`. Older records receive false/NULL defaults. Public book visibility and PDF authorization remain governed by the existing published status. Offline distribution is an additional permission and must never imply catalog publication or private-resource authorization.
