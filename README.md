# Dhamma Vijaya · ဓမ္မဝိဇယ

A birthday commemorative Dhamma Dana for Dhamma families abroad and people practising Vipassana at home. The project aims to preserve and organize the teachings of Panditarama Shwe Taung Gon Sayadaw U Pandita, with practical guidance as the primary focus.

Proposed tagline · အဝေးရောက်နေသော်လည်း တရားနှင့် မဝေးစေရန်။

The [product principles and delivery direction](docs/PRODUCT_PRINCIPLES.md) capture the CTO and Product Owner review.

## Project status

Start with the [11 December 2026 project handoff](docs/HANDOFF.md) for the current worktree, verified features, device evidence and remaining release decisions. The product preview spans web/PWA, Android WebView and Expo mobile; public launch readiness is still gated on editorial, account-provider and release-owner decisions. Mobile versioning, OTA channels and the force-update policy are described in [mobile release instructions](docs/MOBILE_RELEASES.md).

## AGD Phase 00

| Deliverable | Record |
|---|---|
| Source inventory | [Candidate sources](content/sources/INVENTORY.md) |
| Editorial workflow and rights | [Content governance](docs/CONTENT_GOVERNANCE.md) |
| Product requirements and Sati reference | [PRD](docs/PRD.md) |
| Technical decisions | [Architecture](docs/ARCHITECTURE.md) |
| Timer feasibility | [Evidence and device protocol](docs/TIMER_FEASIBILITY.md) |
| Birthday release | [Release plan and gates](docs/RELEASE_PLAN.md) |

Discovery baseline dated 1 December 2026. Scope and acceptance thresholds are proposals. The birthday date, intended launch timezone, reviewer, branding permissions, and real-device results remain open.

## Run the practice preview

```sh
pnpm install --frozen-lockfile
pnpm dev:web
```

Use Node 26.5.0 or a compatible Node version with `node:sqlite`. The Burmese-first preview includes sitting and walking timers, private practice history, the Merit lotus record, PDF reading and online YouTube talks. Run `pnpm test` for practice, catalog, lotus and local admin checks. To check offline use, run `pnpm build`, then `pnpm preview`. Open the preview online once, wait for the service worker to activate, then reload offline. Online catalogs, remote PDFs and YouTube playback require connectivity.

## Expo mobile

The pnpm workspace includes `apps/web`, `apps/api`, `apps/mobile` and `packages/shared`. The Expo starter uses `@repo/shared` for catalog requests, practice recovery and lotus calculations, with SQLite for on-device state and catalog metadata.

```sh
pnpm dev:mobile
pnpm --filter @repo/mobile ios
pnpm --filter @repo/mobile android
pnpm typecheck
pnpm build:mobile
```

The iOS command opens the Xcode simulator. Set `EXPO_PUBLIC_API_ORIGIN` to point the app at a different HTTP(S) catalog API. It defaults to the deployed Dhamma Vijaya Worker. The Expo app opens to a Burmese-first practice screen with an English switch, sitting and walking timers, a Merit activity log with reading reflections, and Journal and catalog summaries. Mobile practice history is saved on the device. The full journal and reading screens are available in the web app.

The Android internal beta APK, native splash and Android safe-area fixes, and the `beta` OTA update setup are recorded in the [Android beta handoff](docs/ANDROID_BETA.md). The APK is a local ignored artifact; the OTA channel has not received a new published bundle yet.

## Android demo

Run `apps/android/build-demo.sh` after `pnpm install --frozen-lockfile`. The script uses Android SDK 36, Build Tools 36.0.0, and a JDK. It outputs a locally signed `artifacts/dhammavijaya-demo.apk` for sideloading on Android 8.0 or newer.

The APK bundles the React app, PDF reader assets and the [teaching search catalog](content/teachings/README.md), which is currently empty. Practice and Merit data are private to the installation. The book and talk catalogs use the configured Worker origin. Users can also open a PDF from their device offline. External source links open in the Android browser.

## Manage the book shelf

The web app fetches `GET /api/v1/books` whenever the Dhamma shelf opens. Each entry links to `GET /api/v1/books/:id/pdf`. The local server stores metadata in SQLite under `.wrangler/local-library/` and seeds numbered PDFs from the two Panditarama source folders as preview records. It preserves existing titles, positions and publication decisions on restart.

Run `node apps/api/manage.js myanmar-01 10 preview "Book title"` to update a local record. A smaller position appears earlier within its collection. Use `draft` to hide a record and its PDF. Reopen the shelf to see updates.

The production Worker reads metadata from the DB (D1) binding and PDFs from the BOOKS (R2) binding. The last recorded preview deployment provisioned D1 and R2 and applied the catalog migrations. To publish a cleared PDF, choose the PDF in the book form and save it with published status. Only `published` records are served remotely. The APK uses the deployed API and supports on-device PDF selection offline.

### YouTube talks

The local catalogue and production D1 use migration `0002_youtube.sql`. The API at `/api/v1/youtube` returns sources ordered by position. The migration seeds the supplied Sayadaw channel and 30 playlists with `published` visibility. Confirm their release and embed clearance before exposing that database publicly. Use the channel's UC identifier, a playlist ID, or a video ID. Channel playback opens its uploads collection.

Manage an entry by its stable ID. Repeat the command with a new title, position, source, or status to edit it. Set the status to `draft` to hide it. The following example adds a local preview of a single video from the English Dhamma Talks playlist.

```sh
node apps/api/manage-youtube.js english-preview video nqydWRzfpIo 5 preview 'English Dhamma talk'
```

For production, apply D1 migrations first and pass `--remote` before the entry ID. Only published rows are returned remotely. Publishing requires authenticated Wrangler access.

## Admin catalog

For local catalog controls, copy `.dev.vars.example` to `.dev.vars` (gitignored) at the repository root and set `LOCAL_ADMIN_PASSWORD`, or pass `LOCAL_ADMIN_PASSWORD` in your shell, then start `pnpm dev:web` (or `pnpm preview` after building). Open `http://127.0.0.1:5173/admin` or `http://localhost:5173/admin` and sign in via the Content Studio sign-in form. Local admin access is restricted to direct loopback connections and stores changes in `.wrangler/local-library/`. See [docs/ADMIN_AUTHENTICATION.md](docs/ADMIN_AUTHENTICATION.md) for the full local setup and production runbook.

Open `/admin` on the production Worker and select **Sign in with Google**. Use the verified Google account configured in `ADMIN_GOOGLE_EMAIL`. Admin privileges are attached to the resulting web session. Administrators can add and edit book and YouTube entries, change their order, publish them, or set them to `draft` to unpublish. In Books → Add entry, choose a PDF, enter the book details and save. Open the same entry to replace its PDF or attach an EPUB. The public shelf currently opens PDF editions. Apply D1 migration `0007_book_epub.sql` before deploying this admin version.

To use Cloudflare Access in place of the Google admin login, follow these steps.

1. Create a Cloudflare Access application covering both `/admin` and `/admin/*` on the intended hostname. Use the same Access application for both paths and an Allow policy restricted to the intended administrators. Leave public app and catalog paths outside that application.
2. Configure the Worker variables `ADMIN_ACCESS_ISSUER` (the full HTTPS team domain without a trailing slash), `ADMIN_ACCESS_AUD` (that application's audience tag), and `ADMIN_EMAILS` (comma-separated administrator emails). If configuring variables in the dashboard, preserve them on subsequent Wrangler deploys with `keep_vars`. The Worker independently validates the Access token and requires an allowlisted email.
3. Deploy and verify that an administrator can sign in and save a draft. Check that a user outside the allowlist and a direct request to an unprotected Worker hostname both get denied. Enable Worker Logs if you need to retain the catalog change events emitted by the Worker.

See the [Cloudflare Access token validation guide](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).

## Google and Facebook Login

The web login callback is `https://dhammavijaya.dhammavijaya.workers.dev/api/v1/auth/facebook/callback`. Register the exact URL in the DhammaVijaya Meta App's **Valid OAuth Redirect URIs**. Configure `FACEBOOK_APP_ID` (`1721488932890103`), `FACEBOOK_AUTH_ORIGIN` (`https://dhammavijaya.dhammavijaya.workers.dev`), and `FACEBOOK_GRAPH_VERSION` (the version selected for the Meta app). Store `FACEBOOK_APP_SECRET` as a Worker secret. For Google, register `https://dhammavijaya.dhammavijaya.workers.dev/api/v1/auth/google/callback` on the web OAuth client and configure `GOOGLE_CLIENT_ID` and the Worker secret `GOOGLE_CLIENT_SECRET`. Both providers check the origin configured in `FACEBOOK_AUTH_ORIGIN`. Apply the D1 migrations through `0005_admin_session.sql` before testing login. The session issuer uses the admin email column for all sign-ins. Verify Facebook with a Meta app tester in development mode.

The Expo app shows the dedication and account screen at launch. It uses the corresponding provider’s HTTPS callback and returns from the system browser to the app’s registered `org.dhammavijaya.mobile` scheme. Test the native redirect in a development or standalone build with that scheme. Expo Go can preview the screens and guest mode. Mobile keeps signed-in practice data in per-account SQLite keys and retains the existing guest records separately. Web practice records still use IndexedDB.

See [Meta's manual login flow](https://developers.facebook.com/documentation/facebook-login/guides/advanced/manual-flow).
