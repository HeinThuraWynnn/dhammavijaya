# Dhamma Vijaya — UI/UX Progress Handoff

**Last Updated:** 11 December 2026 (`Asia/Bangkok`)
**Current Phase:** **Requested Expo mobile UX slice implemented and installed on iPhone and Android emulator; wider Web/PWA acceptance remains open**
**Repository Baseline:** Commit `c34926e` on `main` before the 11 December feature branch commit

### 11 December 2026 — Expo mobile UX and Merit round recovery
- **Navigation and Merit:** Made Merit the home tab and raised it as the center navigation action. Removed the redundant Today tab, moved Journal to the first position, renamed the book tab to `ဓမ္မစာပေ`, and connected the Merit guide actions to their relevant meditation, talks and books tabs.
- **Journal:** Added a compact calendar flow with day, week, month and year filters; separate practice, Merit and lotus views; expandable note details; Burmese date/time and number formatting; and per-day lotus counts from completed six-seed rounds.
- **Merit recovery:** Manual Merit saves now begin a round when needed. Startup reconciliation backfills unassigned historical Merit records and completed timer sessions, so a full six-seed day such as 11 December is restored as a completed lotus round. Repeated categories before a round completes do not start an extra round.
- **Meditation:** Enlarged the setup clock circle, reduced the timer digits and anchored the start action low on the screen. Duration presets now use a balanced three-column layout and display one hour, one and a half hours, and two hours as hours. Precept and offering details open in bottom sheets.
- **Mobile polish:** Made the selected duration labels fit on one line on Android (including Myanmar `၂ နာရီ`) and split the English bottom-navigation label into `Dhamma` / `Books` on iOS and Android.
- **Discussion notes:** The early-stop confirmation accepts an optional `တရားဆွေးနွေးရန်` note. Saved notes appear on the session-saved card and as expandable details in Practice Journal history.
- **Dhamma and books:** Refined talk rows and mini-player controls, added a listening-note flow, improved book shelf and PDF reader controls, and added loading skeletons and download/offline progress UI.
- **Verification (11 Dec):** Merit round regression tests passed (**6/6**); mobile TypeScript check and ESLint passed. iOS Release version `1.0.1 (3)` built, installed and launched on Thomaz’s iPhone; Thomaz confirmed iOS is working. Android release APK version `1.0.1 (3)` built, signature-verified and installed/launched on the Medium Phone emulator. The Worker passed Wrangler dry-run. Cloudflare deployment and OTA publishing remain pending. The broader Web/PWA responsive and editorial acceptance matrix is still open.

---

### 4 December 2026 — Merit rounds and cross-platform refinement
- Added shared daily Merit rounds with six unique categories (`sila`, `saddha`, `viriya`, `panna`, `samadhi`, `sati`), round completion timestamps, duplicate protection and Burmese numeral formatting in `packages/shared/src/meritRounds.ts` and shared models.
- Web Today now presents the six actions and progress for the current round. A completed round can be followed by another; timer sessions of at least ten minutes record sitting/walking practice. Precept, offering, Dhamma reading and listening actions connect to the round, and Journal displays round activity history.
- Expo mobile now surfaces round history/progress, records eligible practice and library activities, and adds a Burmese/English language control and reusable glass-style buttons. Account entry layout, sign-in feedback, talk Now Playing controls, and book shelf language/offline controls were refined.
- Added shared Merit round regression cases in `packages/shared/test/merit-rounds.test.js`.
- **Verification (4 Dec 2026):** `pnpm --filter @repo/shared typecheck`, `pnpm --filter @repo/mobile typecheck`, and `pnpm --filter @repo/web build` passed. Mobile lint completed with 0 errors and 3 warnings (2 existing `require()` style warnings and one hook dependency warning in `MobileBookShelf.tsx`). `git diff --check` passed. `pnpm test` ran 23 tests: 22 passed; the local-admin integration case could not bind `127.0.0.1` (`EPERM`) in this sandbox. Physical-device and visual acceptance remain pending.
- **Review points:** Confirm one activity per category per round is the intended rule; confirm the copy/meaning of six Burmese Merit category actions with an editorial reviewer. Verify round rollover and timer recovery at runtime on Web and Expo.

---

## 1. Phase Acceptance Status

### Phase 0 — Audit & Design System
- **Status:** Complete (`docs/UI_UX_AUDIT.md`, `docs/DESIGN_SYSTEM.md`, `docs/UI_UX_IMPLEMENTATION_PLAN.md`).

### Phase 1 — Design Foundation
- **Status:** **Implementation complete — visual acceptance pending.**
- **Carried-forward verification gaps:**
  - Admin integration test (`apps/api/test/admin.test.js`) blocked by sandbox loopback restrictions (`EPERM 127.0.0.1`).
  - Browser visual and responsive QA.
  - Actual Myanmar font rendering.
  - Installed PWA and Android WebView verification.
  - Physical Android and iOS device testing.

### Phase 2 — Core Practice
- **Status:** **Implementation complete — visual acceptance pending.**

### Phase 2.1 — Visual, Functional, and Regression Acceptance Gate
- **Status:** **Partial — automated acceptance passed; runtime visual acceptance remains pending.**
- Verification evidence: [`PHASE_2_1_VERIFICATION.md`](PHASE_2_1_VERIFICATION.md).
- Web account entry was upgraded to the approved bilingual layout with real provider links; this is build-verified but not screenshot-verified.
- No platform runtime or screenshot requirement is marked passed without evidence.

---

## 2. Phase 2 Implemented Screens & Design Decisions

### Shared Core Practice Logic (`packages/shared`)
- Added `packages/shared/src/journal.ts` (read-only helpers; existing `practice.ts` and `lotus.ts` left completely untouched):
  - `MERIT_SESSION_MIN_MS = 600_000`, `sessionDurationMs`, `sessionMeritSeeds`, `sessionProgress`, `parseLocalDay`, `groupSessionsByDay`, `todayTotalMs`.
- Added targeted regression tests in `packages/shared/test/journal.test.js` covering timer completion, interrupted-session recovery, stop confirmation contract, duplicate completion prevention, `localDay` date grouping, and the 10-minute Merit boundary.

### Web / PWA (`apps/web`)
- **Dedication (`apps/web/src/main.jsx`, `style.css`):** Preserved 3-second duration, recurrence, `sayadaw-u-pandita.jpg`, attribution, credit, and `icon-192.png`; refined portrait frame (`aspect-ratio: 633 / 925` to prevent CLS), bilingual typography spacing, and safe-area padding.
- **Today (`apps/web/src/main.jsx`, `copy.js`, `style.css`):** Elevated starting meditation as primary flow with today's actual practice total pill, Sitting/Walking `<SegmentedControl>`, single-tap duration preset pills (`5, 10, 15, 20, 30, 45, 60`), and `<details className="practice-options">` progressive disclosure for optional Samatha + bell toggle + foreground note.
- **Active Meditation (`apps/web/src/PracticeSession.jsx`):** Isolated 200ms countdown state inside `<ActiveMeditation key={active.id}>` so root `App` does not re-render on ticks; hid primary nav, footer, account bar, and floating player during active sessions on Today; added subtle circular SVG progress ring (with `prefers-reduced-motion` support), posture pill, and accessible `<Dialog>` Stop Confirmation (`Continue meditating` vs `End and save`) to prevent accidental termination.
- **Completion Experience (`PracticeCompletion` in `apps/web/src/PracticeSession.jsx`):** Calm lotus-tinted card showing actual duration practiced, meditation type, Merit seed confirmation **only** when `sessionMeritSeeds(session)` confirms `>= 10 min` (`Vīriya` or `Vīriya · Sati · Samādhi`), and a single `Return to Today` button — zero confetti, scores, or duplicate writes.
- **Journal (`apps/web/src/JournalView.jsx`):** Strictly read-only; groups sessions by `localDay` newest-first with daily totals, Sitting/Walking/Samatha distinctions, actual durations, `Completed` / `Ended early` status badges, empty state CTA back to Today, and incremental `14`-day pagination for long histories.

### Expo Mobile (`apps/mobile`)
- **Dedication (`apps/mobile/AccountEntry.tsx`):** Refined portrait frame, emblem placement, and bilingual dedication copy while preserving 3-second timing and recurrence.
- **Today, Active Meditation & Completion (`apps/mobile/ActiveSession.tsx`, `App.tsx`):** Isolated 250ms tick state into `<ActiveSession key={session.id}>`; added circular `react-native-svg` progress ring respecting `AccessibilityInfo.isReduceMotionEnabled()`, distraction-free active mode (hiding bottom nav and summary cards while active), accessible `Modal` Stop Confirmation, expanded duration presets (`5, 10, 15, 20, 30, 45, 60`), today's actual practice total pill, and calm `<CompletionCard>` with 10-minute Merit confirmation.

---

## 3. Changed Files in Phase 2

- `packages/shared/src/journal.ts` (created)
- `packages/shared/src/index.ts` (modified)
- `packages/shared/test/journal.test.js` (created)
- `apps/web/src/copy.js` (modified)
- `apps/web/src/PracticeSession.jsx` (created)
- `apps/web/src/JournalView.jsx` (created)
- `apps/web/src/main.jsx` (modified)
- `apps/web/src/style.css` (modified)
- `apps/mobile/AccountEntry.tsx` (modified)
- `apps/mobile/ActiveSession.tsx` (created)
- `apps/mobile/App.tsx` (modified)
- `docs/UI_UX_PROGRESS.md` (updated)

---

## 4. Actual Verification Results (After Final Phase 2 Edits)

- `node --test packages/shared/test/*.test.js`: **12 / 12 passed** (`0` failed).
- `./packages/shared/node_modules/.bin/tsc -p packages/shared/tsconfig.json --noEmit`: **Passed** (`0` errors).
- `./apps/mobile/node_modules/.bin/tsc -p apps/mobile/tsconfig.json --noEmit`: **Passed** (`0` errors).
- `./apps/mobile/node_modules/.bin/eslint -c apps/mobile/eslint.config.js apps/mobile/*.ts apps/mobile/*.tsx`: **Passed** (`0` errors, `0` warnings).
- `./apps/web/node_modules/.bin/vite build apps/web`: **Passed** (42 modules transformed; built `dist/index.html`, `dist/sw.js`, CSS `22.26 kB`, JS `266.23 kB`, `PdfReader` `332.59 kB`).
- `cd apps/mobile && HOME=/tmp EXPO_NO_TELEMETRY=1 ./node_modules/.bin/expo export --platform android --platform ios`: **Passed** (iOS 769 modules, Android 768 modules exported to `apps/mobile/dist`).

---

## 5. Visual Evidence, Regression Risks & Remaining Gaps

- **Visual Verification Attempt:** Started Vite dev server at `http://localhost:5173/` and invoked the `browser` reviewer subagent. Browser inspection failed to connect because Chrome remote debugging was unavailable (`Could not find DevToolsActivePort for chrome at /Users/thomaz/Library/Application Support/Google/Chrome/DevToolsActivePort (ENOENT)`). No screenshots were captured; **Phase 2 visual acceptance remains pending**.
- **Regression Risks to Monitor on Real Devices:**
  - Confirm Web Audio 528 Hz completion bell still rings reliably when `ActiveMeditation` invokes `handleComplete` via `onCompleteRef` on desktop and mobile browsers.
  - Confirm `Dialog` (`closedby="any"` + backdrop fallback) behaves cleanly inside the Android WebView demo when dismissing Stop Confirmation.
  - Confirm SVG `strokeDashoffset` ring animation performs smoothly on low-end Android devices in both WebView and Expo.
- **Carried-Forward Verification Gaps:**
  - `apps/api/test/admin.test.js` (sandbox loopback `EPERM 127.0.0.1`).
  - Browser visual & responsive QA (`360×800`, `390×844`, `430×932`, `768×1024`, `1440×900` in `my` and `en`).
  - Actual Myanmar font rendering on target OSes.
  - Installed PWA and Android WebView verification (including `.lotus-preview canvas` bridge).
  - Physical Android and iOS device testing (including `TIMER_FEASIBILITY.md` protocol & foreground bell).

### 7. Phase 2.1 Verification Update (2 December 2026)
- Web production build: **Passed** after account-entry redesign.
- Mobile TypeScript and ESLint: **Passed**.
- Chrome DevToolsActivePort remains unavailable; no browser screenshot evidence was fabricated.
- `adb` is unavailable and CoreSimulatorService is unreachable; Android/iOS runtime acceptance remains blocked.
- Phase 3 remains **not ready** pending Product Owner review and runtime visual evidence.

### 8. Content Studio Admin Authentication Fix & Hardening (2 December 2026)
- **Root cause resolved:** `apps/api/local.js` did not load `.dev.vars`/`.env.local`, no `.dev.vars.example` template existed, and local auth used HTTP Basic Auth rather than a form-based session flow (`apps/web/vite.config.js` also defaulted to IPv6 `::1` only).
- **Implemented:** `.dev.vars` loading with `.dev.vars.example` and `.gitignore` protections, loopback + forwarded-header enforcement, `HttpOnly` session cookies (`dv_local_admin_session`) with rate limiting and expiration, bilingual (`EN`/`MM`) accessible login form with show/hide password toggle and separated config vs credential errors, and production Worker hardening (local password rejection, Cloudflare Access RS256 JWT validation, subroute `403` enforcement, and `Referrer-Policy: same-origin` CSRF compatibility).
- **Verified:** `node --test apps/api/test/admin.test.js` (**6/6 passed** outside sandbox for real loopback TCP), `node --test packages/shared/test/*.test.js apps/api/test/mobile-signup.test.js` (**13/13 passed**), `vite build apps/web`, `tsc --noEmit`, `eslint`, `wrangler deploy --dry-run`, and live headless Google Chrome verification across EN/MM login, show/hide toggle, empty validation, invalid password (`401`), dashboard, logout, and unauthorized API rejection (`401`). Evidence saved in [`docs/admin/qa/`](admin/qa) and documented in [`docs/ADMIN_AUTHENTICATION.md`](ADMIN_AUTHENTICATION.md).

---

## 6. Next Task

Complete the remaining native parity screenshot matrix and iOS PDF/Merit verification. See [`NATIVE_UI_PARITY.md`](NATIVE_UI_PARITY.md).

### 2 December 2026 — Editorial practice and library refinement
- Web Today setup now uses an unboxed editorial composition: the clock is the focal point, sitting/walking and duration choices use quiet selection cues, the actual practice total is unboxed, and the primary action remains prominent.
- Wider Web navigation now uses a restrained underline for selection. The mobile navigation keeps its safe-area-aware fixed placement.
- Web Dhamma books now render as adaptive metadata-led rows rather than fabricated colored book spines and decorative wooden shelves. Titles remain actual catalog titles; PDF format is identified and local PDF selection remains available.
- Expo practice setup now mirrors the quiet clock, frameless task area, and low-chrome option selection. Timer, storage, account, Merit, and catalog logic were not changed.
- Updated `docs/DESIGN_SYSTEM.md` and added `docs/PRODUCT_EXPERIENCE.md` with design decisions and scope limits.
- Verification: `pnpm --filter @repo/web build` passed; `pnpm --filter @repo/mobile typecheck` passed; `pnpm --filter @repo/mobile lint` passed; `git diff --check` passed.
- Visual runtime evidence: not captured. Starting Vite failed with `listen EPERM` on both `0.0.0.0:5173` and `127.0.0.1:5173`; therefore Web screenshot inspection was unavailable. No emulator screenshot was captured during this pass. Do not treat this implementation as visual acceptance for Web, Android, or iOS.
- Remaining work: comprehensive talks/player, PDF reader, Merit and Journal redesign; account/settings and language discoverability; runtime screenshots for Web and native; Burmese review and accessibility text scaling. This pass is a focused implementation slice, not the full requested redesign matrix.

### 2 December 2026 — iOS simulator retry
- Appium launched the installed Expo app on **iPhone 18 Pro, iOS 27.0**, simulator viewport **402×874 points**. Guest entry reached Today successfully.
- Captured actual simulator PNGs (temporary files):
  - Account entry: `/var/folders/_4/tz3rf9h5139904ty_ygwttvw0000gn/T/screenshot_1796157828635.png`
  - Today after guest entry: `/var/folders/_4/tz3rf9h5139904ty_ygwttvw0000gn/T/screenshot_1796157844314.png`
  - Merit tab: `/var/folders/_4/tz3rf9h5139904ty_ygwttvw0000gn/T/screenshot_1796157862508.png`
  - Dhamma Talks tab: `/var/folders/_4/tz3rf9h5139904ty_ygwttvw0000gn/T/screenshot_1796157872836.png`
- Native accessibility hierarchy confirmed the Burmese Today header, 15:00 clock, sitting/walking controls, duration choices, primary action, and nav entries. Guest and Merit/Talks tab navigation responded.
- Android emulator attempt remains unavailable: Appium reports neither `ANDROID_HOME` nor `ANDROID_SDK_ROOT` is set. No Android runtime evidence is claimed.
- The PNGs are in the system temporary directory, not committed workspace artifacts. Full screenshot-by-screenshot visual critique and longer flows (active timer, PDF, player playback) remain outstanding. Appium session was closed after capture.

### December 2 redesign review

Web captures in artifacts/design-review cover Today, Merit, library, Journal and dedication at 320, 390, 768 and 1365 CSS pixels. Desktop uses English after the dedication. Reviewing the first phone rendering led to replacing the multirow duration presets with a selector and placing Begin above bell settings. The iPhone simulator account screen was captured from a locally bundled build. The iOS before image shows completion and is not a matched account comparison.

The shared/API regression suite passed 20 tests. Mobile lint, typecheck and web build passed. Android visual acceptance, all intermediate Merit states, external playback failures and the 466-page PDF still require runtime review.

### 2 December 2026 — Current worktree status

- The latest review added responsive design-review captures and deeper phone flow captures under `artifacts/`; these include Today, Merit, library, Journal, dedication, talk listening, active timer, stop confirmation, completion, and PDF page-restore evidence. See the files in `artifacts/` for the captured viewport and flow names.
- Native refinements include a more compact duration selector, clearer primary action placement, Android status-bar spacing, Now Playing behavior, and adjustments to book, talk, PDF, Merit and account screens. Web refinements include responsive shelf and player behavior, PDF page handling, information pages, and typography/layout adjustments.
- `docs/DESIGN_SYSTEM.md`, `docs/NATIVE_UI_PARITY.md`, and this progress record were updated to reflect the current design direction and evidence.
- Verification results carried from the latest review: shared/API regression suite 20 tests passed; mobile lint and typecheck passed; web production build passed. `git diff --check` also passed for this worktree. These commands were recorded by the implementation review and are not rerun as part of this status edit.
- Runtime evidence now includes Web responsive captures, Android emulator flows, and an iOS simulator account capture. This evidence improves confidence but does not close platform acceptance: Android/iOS full device coverage, remaining Merit states, external playback failures, Burmese editorial review, and accessible text scaling remain open.
- Release status: development preview. A later deployment in this worktree now serves the landing page at `/` and the app at `/preview/`; see the deployment update below.

### 2 December 2026 — Landing page and preview URL

- The Worker root now serves the public About/landing page. The web app is linked from `/preview/` and built with that base path; API and Content Studio paths continue using the Worker origin.
- Landing page copy explains the product and browser-local preview, and links to About, privacy and data-deletion pages.
- Deployed Worker version `7c7c7e8e-f646-4b9c-9c83-f8eea5bc8bd2` serves the landing and preview routes. Live checks returned HTTP 200 for `/`, `/preview/`, its JavaScript bundle, and `/api/v1/books`.

### 2 December 2026 — Web library access policy

- Removed the device-local PDF picker from the Web Books screen and removed the reader's local `File` loading path. Web users can read published catalog PDFs uploaded by an administrator.
- The Android WebView demo retains its existing local PDF picker; the restriction applies to the Web preview.
- Verified with `WEB_BASE_PATH=/preview/ pnpm build` and a source check for the removed picker labels/input. The updated Worker deployment is version `7c7c7e8e-f646-4b9c-9c83-f8eea5bc8bd2`; live `/preview/` and `/api/v1/books` requests returned HTTP 200.

Android release build succeeded using Android Studio's Java runtime. Captured account, Today, Merit and listening collection on emulator-5554. Android status-bar padding received a further minimum-height adjustment after capture. Web PDF QA opened the published 466-page book, navigated to page 466 and confirmed that reopening restored 466. The phone flow captures also show a local PDF, the listening sheet, active timer, stop confirmation and completion.
