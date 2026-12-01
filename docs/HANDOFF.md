# Dhamma Vijaya project handoff

Snapshot taken on 1 December 2026 (Asia/Bangkok). The current working tree is a development preview on `main`, based on commit `6c1556c`. It includes changes and untracked source files beyond that commit. Treat the working tree as the source for this snapshot until the intended files are reviewed and committed.

## Update on 2 December 2026 (Asia/Bangkok)

The local web and Expo development servers were verified and left running. Web is available at `http://127.0.0.1:5173`; Expo Metro is available on port `8092`, with the current LAN project URL `exp://192.168.1.45:8092`.

Device verification completed on the iPhone 17 simulator: the app opened as a guest, the `တရားတော်များ` tab and a talk opened, YouTube playback advanced beyond `0:00`, and closing the player returned to the talk list. The Android emulator opened Expo Go and the Dhamma Vijaya project, but remained on the saved meditation/timer screen during this pass; talk playback was not verified there. No YouTube error was shown.

The talk player now supports a persistent Now Playing/minimized state. On web, the player can be minimized to a floating control with reopen and close actions. On Expo mobile, the modal can be minimized to a bottom floating control while retaining the selected talk state; selecting another talk restores the full player. Fullscreen YouTube controls remain available inside the expanded player.

## Current preview

| Area | Implemented | Where to continue |
|---|---|---|
| Identity and navigation | Three-second dedication on each app load with Sayadaw U Pandita’s portrait, bilingual name and credit. Burmese-first UI with an English switch. The transparent emblem is shared across the splash, header, favicon, PWA and Android launcher in size-appropriate variants. | [App shell](../apps/web/src/main.jsx), [web assets](../apps/web/public) |
| Today and Journal | Sitting and walking countdowns, optional Samatha classification for sitting, a foreground completion bell, daily practice total and read-only history. Deadline-based recovery and IndexedDB transactions reconcile an interrupted session on return. | [Timer rules](../packages/shared/src/practice.ts), [local storage](../apps/web/src/storage.js) |
| Merit | Users can log activities and see a private lotus record. Seeds can carry across days. A day with all six seeds earns a large lotus. Practice sessions contribute after ten minutes. A lotus card can be saved or shared, with a native Android path. | [Merit screen](../apps/web/src/Lotus.jsx), [lotus rules](../packages/shared/src/lotus.ts), [Android wrapper](../apps/android/src/org/dhammavijaya/demo) |
| Dhamma | Published teaching search, Myanmar and English PDF shelves, on-device PDF selection, remembered pages and reading activity logging. The online YouTube list opens a floating preview and loads the embed on an explicit play action. The web and Expo talk players can be minimized to a Now Playing floating control and restored without losing the selected talk. | [Teaching catalog](../content/teachings/README.md), [PDF reader](../apps/web/src/PdfReader.jsx), [web talk player](../apps/web/src/DhammaPlayer.jsx), [mobile talk player](../apps/mobile/TalkPlayer.tsx) |
| Web and Android delivery | Vite builds a PWA shell with precached branding and PDF.js support assets. The locally signed Android WebView APK bundles the web build and loads the remote book and talk catalogs from the configured Worker origin. | [Offline shell](../apps/web/service-worker.js), [APK build](../apps/android/build-demo.sh), [API](../apps/api/worker.js) |

The bundled teaching search catalog is empty. The local book shelf currently returns 55 PDF records, seeded from 29 Myanmar and 26 English PDFs. The source folders also contain an English EPUB outside the PDF shelf. The YouTube migration seeds 31 entries, one channel and 30 playlists, with status `published`. This is the code’s visibility status. Review source provenance and embedding clearance before public release.

## Accounts, admin and mobile

| Runtime | What the next maintainer inherits |
|---|---|
| Web/PWA | The account panel reads the Worker session and offers the configured Google and Facebook providers. Web practice, Journal and Merit share the browser origin’s IndexedDB across sign-ins. PDF positions use localStorage. |
| Android WebView demo | The APK bundles the web shell, supports device PDF selection and native lotus export, and reads the online catalog from the Worker. The web account panel skips the app-assets origin. |
| Expo Android and iOS | After the dedication, users can continue as a guest or sign in through the system browser. Today includes sitting and walking timers and Journal and library summaries. Merit includes a six-seed emblem and activity log with precept counts, reading reflections, offerings and listening. SQLite separates guest practice from each signed-in account’s practice and Merit. SecureStore holds the session token. |
| Worker | D1 stores accounts, sessions and temporary native login codes alongside the catalogs. The two provider identities are separate. Cross-provider linking, guest import and cross-device practice sync remain open. |
| Catalog admin | Local Vite uses a password and SQLite. On the Worker, the configured owner can use Google admin login, or operators can configure Cloudflare Access with an email allowlist. Upload cleared PDFs through R2 and use the object key in the form. Publishing a book checks that the object exists. |

The site also includes bilingual information at `/about`, `/privacy` and `/data-deletion`. Account deletion requests go to the project mailbox. Device records have separate erasure instructions.

## Verification on 1 December 2026

Run these from the workspace root after `pnpm install --frozen-lockfile`. The [README](../README.md) has the development commands and platform prerequisites.

| Command | Result in this working tree |
|---|---|
| `pnpm test` | All 7 passed. Six exercise practice, teaching catalog and lotus rules. The seventh exercises local admin book and talk forms using a loopback HTTP server. |
| `pnpm typecheck` | Shared and mobile TypeScript checks passed. |
| `pnpm build` | Vite produced the web bundle and service worker. |
| `pnpm build:mobile` | Expo exported Android and iOS bundles. Physical-device behavior and OAuth redirects still need testing. |

An earlier local check returned 55 books and 31 YouTube sources, HTTP 200 for a known PDF HEAD and 404 for an unknown book. An earlier Android WebView build produced a signed `artifacts/dhammavijaya-demo.apk`. Rebuild with `bash apps/android/build-demo.sh` before distributing the current tree. Preserve the demo signing key for updates to existing installations.

## Last recorded deployment

The earlier deployment checkpoint recorded Worker version `a74d9dc9-b050-4363-b5bd-4ed0e6582a44`, successful homepage and catalog requests, D1 catalog migrations 0001–0002 applied, all 31 remote YouTube entries in draft and an empty R2 book bucket. That checkpoint predates the account and admin changes. The last Meta dashboard check recorded an unpublished app with tester access and callback registration pending. Current Worker version, remote migration history and provider dashboard settings were not rechecked for this update. [Worker configuration](../wrangler.jsonc) · [Migration files](../apps/api/migrations)

## Handoff by workstream

1. **Backend and deployment.** Compare the deployed Worker and D1 migration history against this tree. Account login uses migrations through `0005_admin_session.sql`, including when issuing an ordinary session. Confirm both providers’ HTTPS callbacks and Worker settings using the [account setup](../README.md#google-and-facebook-login). Test success, cancellation, sign-out and return to the app on web and on native builds. Verify the designated Google administrator can save a draft and an ordinary session is denied.
2. **App UI and device QA.** Start in guest mode, save a practice session and Merit entry, then switch between two accounts in Expo and check that each sees its own records. On web, account switching still exposes the same browser-local history. Agree on shared-device behavior before promising account isolation. Run the [timer device protocol](TIMER_FEASIBILITY.md), installed PWA offline reload, PDF selection and page restore, Android lotus save/share, YouTube play and fallback, and Worker PDF range reads from the WebView.
3. **Editorial and release.** Assign the reviewer and publisher. Record clearance for each public use of books, embeds, portrait, emblem and credits. Verify remote visibility before enabling the catalog. Confirm the birthday date, timezone and scope for the introductory path, Journal notes and backup/restore. [Governance](CONTENT_GOVERNANCE.md) · [Release gates](RELEASE_PLAN.md)
4. **Repository transfer.** A checkout of the base commit alone omits the new apps, shared package and other untracked source. Review those files with the workspace manifests and lockfile before committing. Keep OAuth credentials, signing keys, generated builds, local databases and Finder metadata out of the transfer. Agree on authorized storage for the acquisition PDFs and EPUB.
