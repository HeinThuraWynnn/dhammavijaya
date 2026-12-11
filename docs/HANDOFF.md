# Dhamma Vijaya project handoff

Snapshot updated on 11 December 2026 (Asia/Bangkok). The Worker root serves the landing page; `/preview/` serves the Web app. User-facing Web PDF reading is restricted to published catalog items uploaded by an administrator. The project remains a development preview. Verification notes below are dated evidence; they do not imply a complete release acceptance.

## Release and device update — 11 December 2026 (Asia/Bangkok)

- Web: the Worker root serves the landing page and `/preview/` hosts the phone-frame web app. The combined web/mobile/shared changes were pushed as merge commit `8aaf91d` and deployed to Worker version `e782780d-7609-4c8d-811c-4c93bba2343b`. Web updates include the reader layout, talk player, menu icon, timer bell, and merit/journal flow refinements.
- Mobile: account entry now links to About, Privacy policy, and Data deletion for signed-in and guest users (commit `84d967e`). Android and iOS production-channel updates were published for their matching fingerprint runtimes. The mobile app configuration explicitly requests the `beta` update channel, so production-channel publication alone does not update existing beta installs.
- Android: the installable preview APK for `84d967e` is building on EAS; see [build status](https://expo.dev/accounts/thomazw/projects/dhamma-vijaya/builds/5a58e347-902a-4049-bd2c-c4bbc15cffe6). At the time of this note it was in progress; no APK download was yet confirmed. A separate production Android store build was queued. Check signing and version compatibility before distributing builds.
- iOS: the existing `org.dhammavijaya.mobile` version `1.0.1 (3)` was launched on Thomaz’s connected iPhone 11 via CoreDevice. This confirms launch of the installed binary, not installation or verification of the latest changes. A new iOS production build could not start because Expo distribution credentials require interactive setup.
- Verification: shared and mobile typechecks and Android/iOS Expo exports passed. The combined test suite passed 29 of 30 tests; the local admin integration test expected a published book without its PDF and received HTTP 409. Physical-device visual checks, timer bell playback, web mini-player continuity and OTA delivery remain unverified for this release.

## Worktree update — 11 December 2026 (Asia/Bangkok)

The Expo mobile feature pass now includes a centered Merit home action, a calendar-based Journal with practice/Merit/lotus views and day/week/month/year filters, expandable notes, Burmese number/date formatting, and per-day lotus counts. Startup reconciliation repairs historical six-seed rounds, including a completed 11 December round that was previously saved without round associations. New Merit entries start a round automatically.

Meditation setup uses an enlarged clock, lower primary action, and aligned duration presets through 2 hours. Precept and offering forms open as bottom sheets. An optional `တရားဆွေးနွေးရန်` note can be added when ending a session; it appears on the saved-session card and expands in Practice Journal history. Talk rows/player notes, book/PDF controls, skeleton loading and offline-download progress were also refined.

Verification on 11 December: shared Merit-round regressions passed 6/6, mobile typecheck and lint passed, and iOS Release and Android release builds were made from version `1.0.1` (iOS build `3`, Android code `3`). The new APK details are in the [Android beta handoff](ANDROID_BETA.md). Android visual checks confirmed the Burmese timer presets and two-line English `Dhamma / Books` tab; iOS was installed, launched and confirmed working by Thomaz. The [mobile release guide](MOBILE_RELEASES.md) records OTA and minimum-version policy setup. The Worker bundle passed dry-run; Cloudflare deployment and Expo OTA publishing have not been performed. The broader Web/PWA viewport, accessibility and editorial review matrix remains open.

## Worktree update — 4 December 2026 (Asia/Bangkok)

The current uncommitted work adds daily Merit rounds across Web and Expo: each round tracks the six categories once, marks completion, permits starting another round, and records qualifying completed timer sessions (10 minutes or more). Precept, offering, book reading and talk listening flows now record their related activities; Web Journal and Expo Merit show round activity history. Shared round helpers and regression cases were added. Expo account entry now shares the app language control, shows provider-specific sign-in progress, and has layout/touch-control refinements; mobile shelf and talk player controls were also refined.

Verification on 4 December: shared and mobile typechecks passed, Web production build passed, and `git diff --check` passed. Mobile lint completed with 0 errors and 3 warnings (two `require()` style warnings and one hook dependency warning in `MobileBookShelf.tsx`). `pnpm test` reported 22/23 passing; the local-admin integration test could not bind `127.0.0.1` (`EPERM`) in the sandbox. Web/Expo visual and physical-device acceptance remains outstanding, along with editorial review of the six category action wording. See [UI/UX progress](UI_UX_PROGRESS.md) for scope and review notes. Remote D1 migration status and deployment version have not been rechecked in this update.

## Physical iOS install and offline work — 2 December 2026

Xcode built a signed Release of `org.dhammavijaya.mobile`. Metro packages the PDF.js runtime and worker as local `.pdfjs` assets for the WebView. Both the iPhone 11 and iPad mini 7 installed the build. At the owner's request, MEOE was removed from the iPhone to free a development-profile app slot.

Both devices denied the launch request with CoreDevice error 10002. Check developer trust on each device under Settings → General → VPN & Device Management, then open the app and record the result for each device. If launch is still denied after trust is confirmed, inspect the signing profile and entitlements. Physical-device UI and offline checks remain pending.

This checkpoint also includes offline account entry, connectivity status, local book downloads and catalog eligibility metadata. Remote application of migration `0008_offline_book_metadata.sql` is unverified. See the [offline architecture](OFFLINE_ARCHITECTURE.md) and [offline QA matrix](OFFLINE_QA_MATRIX.md).

## Project-wide status on 2 December 2026

The project has a working preview across the web/PWA, Android WebView demo and Expo Android/iOS app. Implemented scope includes Burmese-first practice timers and history, Merit activity records, book/PDF and YouTube catalogs, native account entry, and local plus Worker-backed catalog administration. The Content Studio has its own [implementation handoff](admin/ADMIN_PROGRESS.md); native parity and remaining device checks are in [NATIVE_UI_PARITY.md](NATIVE_UI_PARITY.md). This is a development preview, not a release-ready public product: teaching search has no catalog entries, content and branding clearance/review are pending, production OAuth/admin configuration needs a fresh check, and launch date, timezone, owners and release scope are undecided.

Workspace verification notes are evidence from prior runs recorded in the documents below; use the dated and scoped entries rather than treating their test totals as one cumulative result. The last Web build passed, and live checks returned HTTP 200 for `/`, `/preview/`, the preview JavaScript bundle and `/api/v1/books`. The latest scope and known gaps are in [UI_UX_PROGRESS.md](UI_UX_PROGRESS.md) and [NATIVE_UI_PARITY.md](NATIVE_UI_PARITY.md).

## Update on 2 December 2026 (Asia/Bangkok)

The local web and Expo development servers were verified and left running. Web is available at `http://127.0.0.1:5173`; Expo Metro is available on port `8092`, with the current LAN project URL `exp://192.168.1.45:8092`.

Device verification completed on the iPhone 17 simulator: the app opened as a guest, the `တရားတော်များ` tab and a talk opened, YouTube playback advanced beyond `0:00`, and closing the player returned to the talk list. The Android emulator opened Expo Go and the Dhamma Vijaya project, but remained on the saved meditation/timer screen during this pass; talk playback was not verified there. No YouTube error was shown.

The talk player now supports a persistent Now Playing/minimized state. On web, the player can be minimized to a floating control with reopen and close actions. On Expo mobile, the modal can be minimized to a bottom floating control while retaining the selected talk state; selecting another talk restores the full player. Fullscreen YouTube controls remain available inside the expanded player.

The same day, native parity work added a layered six-seed Merit emblem, more balanced seed controls and Burmese-safe line height. Expo Dhamma now separates books and talks, provides Myanmar/English shelf selection, and uses an in-app PDF.js viewer with page and zoom controls. Android emulator screenshots/evidence are recorded in [NATIVE_UI_PARITY.md](NATIVE_UI_PARITY.md); iOS Merit and PDF parity are not yet verified. Content Studio local sign-in was repaired and hardened, and the studio now has overview, book and talk library/editor routes. The documented admin browser screenshots and behavior checks are in [docs/admin/ADMIN_PROGRESS.md](admin/ADMIN_PROGRESS.md) and `docs/admin/qa/`.

## Android beta update on 2 December 2026 (Asia/Bangkok)

An updated Expo Android APK was built as `artifacts/Dhamma-Vijaya-1.0.0-beta.apk` (version code 2). It uses the real Dhamma Vijaya logo on the native splash, device safe-area insets for status/navigation bars, clearer sitting and `စင်္ကြံတရား` mode controls, and Expo Updates configured for the `beta` channel. The APK signature, emulator installation and practice-screen layout were checked; mobile typecheck and lint passed. OTA update download/reload was not verified because the emulator had no network. No bundle was published to the beta channel, and the APK is ignored by Git. See the [Android beta handoff](ANDROID_BETA.md) for the hash, build details, OTA status and limitation of the local minification workaround.

## Current preview

| Area | Implemented | Where to continue |
|---|---|---|
| Identity and navigation | Three-second dedication on each app load with Sayadaw U Pandita’s portrait, bilingual name and credit. Burmese-first UI with an English switch. The transparent emblem is shared across the splash, header, favicon, PWA and Android launcher in size-appropriate variants. | [App shell](../apps/web/src/main.jsx), [web assets](../apps/web/public) |
| Today and Journal | Sitting and walking countdowns, optional Samatha classification for sitting, a foreground completion bell, daily practice total and read-only history. Deadline-based recovery and IndexedDB transactions reconcile an interrupted session on return. | [Timer rules](../packages/shared/src/practice.ts), [local storage](../apps/web/src/storage.js) |
| Merit | Users can log activities and see a private lotus record. Seeds can carry across days. A day with all six seeds earns a large lotus. Practice sessions contribute after ten minutes. A lotus card can be saved or shared, with a native Android path. | [Merit screen](../apps/web/src/Lotus.jsx), [lotus rules](../packages/shared/src/lotus.ts), [Android wrapper](../apps/android/src/org/dhammavijaya/demo) |
| Dhamma | Published teaching search, Myanmar and English PDF shelves, remembered pages and reading activity logging. The Web app reads published catalog PDFs uploaded by an administrator; local PDF selection is disabled for Web users. The Android demo retains its on-device PDF selection. The online YouTube list opens a floating preview and loads the embed on an explicit play action. The Web and Expo talk players can be minimized to a Now Playing floating control and restored without losing the selected talk. | [Teaching catalog](../content/teachings/README.md), [PDF reader](../apps/web/src/PdfReader.jsx), [web talk player](../apps/web/src/DhammaPlayer.jsx), [mobile talk player](../apps/mobile/TalkPlayer.tsx) |
| Web and Android delivery | The Worker root displays the product landing page; `/preview/` hosts the Web/PWA app. Vite builds the app with a scoped base path and service worker. The locally signed Android WebView APK bundles the web build and loads the remote book and talk catalogs from the configured Worker origin. | [Offline shell](../apps/web/service-worker.js), [APK build](../apps/android/build-demo.sh), [API](../apps/api/worker.js) |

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

## Later verification evidence recorded on 2 December 2026

- **Core practice/UI acceptance notes:** [UI_UX_PROGRESS.md](UI_UX_PROGRESS.md) records 12/12 shared tests, shared/mobile typechecks, mobile lint, web build and Expo Android/iOS exports for its Phase 2 checkpoint. It also records that browser/runtime visual acceptance and timer/device protocol checks remain pending.
- **Content Studio:** [admin handoff](admin/ADMIN_PROGRESS.md) records shared/signup tests 13/13, admin integration tests 2/2 from a run outside the sandbox, typechecks, lint, Vite build, Wrangler dry-run and Chrome screenshots/flows. [Authentication runbook](ADMIN_AUTHENTICATION.md) documents setup and production checks. These are recorded results, not rerun in this snapshot.
- **Native parity:** [native handoff](NATIVE_UI_PARITY.md) records Android emulator inspection and an iPhone 17 talk playback check. Android talk playback, iOS Merit/PDF behavior, full screen/size matrix, installed PWA and physical-device timer/audio behavior still need evidence.
- **Phase 2.1 acceptance:** [verification matrix](PHASE_2_1_VERIFICATION.md) records an earlier tooling-blocked checkpoint. Later device/admin findings above update some areas, but do not close the full cross-platform matrix. In particular, admin Chrome screenshots do not count as general web account-entry or app acceptance screenshots.

## Last recorded deployment

The latest deployment published the landing page and preview at Worker version `7c7c7e8e-f646-4b9c-9c83-f8eea5bc8bd2`. Live checks on 2 December 2026 returned HTTP 200 for `/`, `/preview/`, the preview JavaScript bundle and `/api/v1/books`. This deploy did not apply D1 migrations. Provider dashboard settings and OAuth callbacks were not re-audited. [Worker configuration](../wrangler.jsonc) · [Migration files](../apps/api/migrations)

## Handoff by workstream

1. **Backend and deployment.** Compare the deployed Worker and D1 migration history against this tree; the repository contains migrations through `0007_book_epub.sql`. Account login needs migrations through `0005_admin_session.sql`, while the current EPUB admin workflow also needs `0007_book_epub.sql` applied before deployment. Confirm both providers’ HTTPS callbacks and Worker settings using the [account setup](../README.md#google-and-facebook-login). Test success, cancellation, sign-out and return to the app on web and native builds. The current admin tests cover local and Worker authorization behavior, but deployed Worker settings and live provider callbacks still need confirmation. Recheck that the designated administrator can save a draft and an ordinary session is denied in the deployed environment.
2. **App UI and device QA.** Start in guest mode, save a practice session and Merit entry, then switch between two accounts in Expo and check that each sees its own records. On web, account switching still exposes the same browser-local history. Agree on shared-device behavior before promising account isolation. Run the [timer device protocol](TIMER_FEASIBILITY.md), installed PWA offline reload, admin-published PDF page restore and Worker PDF range reads, Android on-device PDF selection, Android lotus save/share, and YouTube play and fallback.
3. **Editorial and release.** Assign the reviewer and publisher. Record clearance for each public use of books, embeds, portrait, emblem and credits. Verify remote visibility before enabling the catalog. Confirm the birthday date, timezone and scope for the introductory path, Journal notes and backup/restore. [Governance](CONTENT_GOVERNANCE.md) · [Release gates](RELEASE_PLAN.md)
4. **Repository transfer.** Review `git status` before further commits. The local Android beta APK is ignored and is not part of the source commit. Keep OAuth credentials, signing keys, generated builds, local databases and Finder metadata out of transfers. Agree on authorized storage for acquisition PDFs and EPUB.
