# Dhamma Vijaya — UI/UX Audit (Phase 0)

**Date:** 1 December 2026 (`Asia/Bangkok`)
**Repository Baseline:** Commit `db15398` on `main` (on top of `6c1556c` / `origin/main`)
**Audited Runtimes:** Web/PWA (`apps/web`), Android WebView Demo (`apps/android`), Expo React Native iOS/Android (`apps/mobile`), Static Legal/Info Pages (`apps/web/public/{about,privacy,data-deletion}`), and Catalog Admin (`apps/api/admin.js`).

---

## 1. Verification Baseline & Environment Notes

Checks run on the current working tree prior to any edits:

| Check | Command | Observed Result |
|---|---|---|
| Shared & API unit tests | `node --test packages/shared/test/*.test.js apps/api/test/*.test.js` (Node `v26.5.0`) | **6 / 7 passed.** All `@repo/shared` tests passed (teaching search, lotus carry-over and upgrade, countdown deadline recovery, expiry finalization, early finish). `apps/api/test/admin.test.js` failed in the standard sandbox with `connect EPERM 127.0.0.1` due to loopback port restrictions. |
| TypeScript checks | `tsc -p packages/shared/tsconfig.json --noEmit` & `tsc -p apps/mobile/tsconfig.json --noEmit` | **Passed** (exit code 0). |
| Package manager check | `pnpm test` | Blocked in standard offline sandbox (`GET https://registry.npmjs.org/@pnpm%2Fexe: Forbidden - 403`). |
| Live Web App & Screenshots | Vite dev server (`http://localhost:5173/`, `VITE v8.4.0`) + browser subagent | Dev server started cleanly, **but automated browser screenshot capture could not run** because Chrome remote debugging (`DevToolsActivePort`) was not active on the host (`ENOENT`) and `playwright` CLI is not installed locally. Zero screenshots are fabricated; baseline screenshots should be captured once Chrome remote debugging (`chrome://inspect/#remote-debugging`) is enabled prior to Phase 1 edits. |

---

## 2. Screen & Runtime Inventory

| Screen / Flow | Web / PWA (`apps/web`) | Android WebView (`apps/android`) | Expo Mobile (`apps/mobile`) | Parity & Observations |
|---|---|---|---|---|
| **Dedication / Entry** | `src/main.jsx` (`L173–187`): 3-second splash with `images.png` (`54×54`), `sayadaw-u-pandita.jpg`, bilingual title, attribution, and credit. | Bundles Web shell; renders identical dedication on `appassets.androidplatform.net`. | `AccountEntry.tsx` (`L114–145`): 3-second splash with `icon-192.png`, `sayadaw-u-pandita.jpg`, Burmese dedication, then switches to Sign-In / Guest screen. | Expo blocks entry behind an Account/Guest gate after splash; Web enters Today directly. Web lacks credit footer on main screen and has a `class` JSX bug on line 183. |
| **Today & Meditation Setup** | `src/main.jsx` (`L209–247`): Sitting/Walking radio fieldset, duration `<select>` (`5–60`), optional Samatha checkbox (when sitting), bell checkbox, Start CTA, Today's total (`todayMs`), `<FacebookAccount />` above title. | Identical to Web shell. | `App.tsx` (`L311–355`): Sitting/Walking chips, duration chips (`5, 10, 15, 30`), Start CTA, Journal & Dhamma summary cards. | Mobile lacks Samatha option, `20/45/60` min durations, foreground bell toggle/hint, and Today's total duration readout. |
| **Active Meditation & Completion** | `src/main.jsx` (`L214–245`): Replaces duration/checkboxes with `Stop` button; keeps header, nav tabs, and `<FacebookAccount />` visible. Plays 528 Hz WebAudio sine bell if foreground & within 1s of deadline. | Identical to Web shell. | `App.tsx` (`L321–339`): Hides mode/duration pills, displays countdown in boxed `clockFace`, switches button to `End and save`. | Neither platform offers a calm progress indicator or confirmation before ending a session early. Web keeps full chrome visible during meditation. |
| **Journal (Practice History)** | `src/main.jsx` (`L249–261`): Read-only chronological `<ul>` showing posture, formatted timestamp, and minutes (`< 1 min` or `N min`). | Identical to Web shell. | Summary card on Today only (`sessions` and `lotuses` counts). No dedicated Journal list screen yet. | Web history has no date grouping, daily subtotals, Samatha distinction, or completed vs ended-early indicator. Remains strictly read-only per scope. |
| **Merit & Lotus Record** | `src/Lotus.jsx`, `src/lotusCard.js`: 6-region masked emblem, current/longest streak readout, activity `<select>`, precept/reading/offering inputs, private activity `<details>`, lotus history `<details>`, inline `<canvas>` preview + share/save. | Intercepts `lotus-export://share` and `lotus-export://save`, reads `.lotus-preview canvas` via `MainActivity.java` (`L49–58`) for native share sheet / `ACTION_CREATE_DOCUMENT`. | `App.tsx` (`L237–309`), `MeritEmblem.tsx`: SVG masked emblem, 6 seed badges (`✓`), activity/precept/offering chips, reflection input, reverse-chronological log. No card export/share yet. | Web hides the 6 seed names visually (`.seeds` CSS exists in `style.css` but is unused). Both platforms foreground streak counts right beneath the emblem. |
| **Dhamma Library & Teaching Search** | `src/DhammaSearch.jsx`, `src/BookShelf.jsx`: Talks panel, 55-book dark wood 3-column shelf (`myanmar` / `english` `<select>`), local device PDF `<input type="file">`, teaching search (`catalog.json`, currently empty) at bottom. | Same UI; `MainActivity.java` (`L34–43`) bridges `<input type="file">` to `ACTION_OPEN_DOCUMENT` (`application/pdf`). | Summary card on Today only (`books` and `talks` counts + `Last saved catalog` offline notice). No reader or talk playback in Expo yet. | Teaching search sits below 55 books; 3-column dark wood grid cramps Burmese book titles on small phones; no title filter. |
| **PDF Reader** | `src/PdfReader.jsx`, `src/pdfViewport.js`: Back button, title, Prev/Page `<select>`/Next, Zoom `<select>` (`100%/150%/200%`), PDF.js canvas, localStorage page memory, collapsible chapter-reflection form. | Same UI inside WebView; loads remote PDFs from `hostedApiOrigin` with byte-range requests. | Not implemented in Expo. | Toolbar is not sticky; zoom dropdown is awkward on touch devices; no visible indication that page position is saved; error state lacks Retry. |
| **Dhamma Talks & Floating Player** | `src/DhammaPlayer.jsx`: `<select>` dropdown of 31 talks (`title · kind`), `Open preview` CTA, fixed bottom-right `FloatingPlayer` with `+`/`−`/`×`, explicit `▶ Play talk` button before loading `youtube-nocookie.com` iframe, `Open on YouTube` link. | Same UI; external YouTube link opens Android browser via `Intent.ACTION_VIEW`. | Not implemented in Expo. | 31 items in a native `<select>` are hard to scan; `r.kind` (`video`/`playlist`/`channel`) is unlocalized English in Burmese UI; player buttons are unstyled defaults. |
| **Account & Settings** | `src/FacebookAccount.jsx`: Inline panel above content tabs when Google/Facebook enabled or logged in; shows display name + Sign out form or provider `<a>` links. | Skipped on `appassets.androidplatform.net` (`FacebookAccount.jsx:7`). | `AccountEntry.tsx`: Post-splash Sign-in / Guest entry screen + header `Account` button; PKCE OAuth via `expo-web-browser` + `SecureStore`; per-account SQLite isolation. | Web shares browser IndexedDB across sign-ins; neither explains local-only storage clearly at sign-in; no sign-out confirmation; Web app has no links to `/about`, `/privacy`, `/data-deletion`. |
| **About, Privacy, Data Deletion** | `apps/web/public/{about,privacy,data-deletion}/index.html` + `information.css`: Static bilingual pages with header/footer nav. | Accessible only via direct URL (no link from main app). | Not linked from Expo UI. | Typography/colors (`#faf7ef`, `#4c422a`, `Georgia`) differ slightly from main Web (`#faf6ed`, `#7d3e29`) and Mobile (`#f8f4eb`, `#4a3d28`). |
| **Catalog Admin** | `apps/api/admin.js`: Server-rendered HTML at `/admin` with Google owner sign-in or Cloudflare Access; collapsible `<details>` forms for Books & YouTube. | N/A | N/A | Login screen (`L138–140`) is unstyled bare HTML without `<html>`/`lang`; status labels are tiny `<small>` tags; validation errors return raw plain text without back navigation. |

---

## 3. Prioritized Findings

### P0 — Critical UX, Accessibility, Cultural/Principle Alignment & Defects

- **P0-1: Expo launch blocks behind an Account Sign-In Gate**
  - *Location:* `apps/mobile/AccountEntry.tsx:121-144`
  - *Issue:* After the 3-second dedication, Expo shows an account gate where `Continue with Facebook` is the dominant primary dark button and `Continue as guest` is a low-emphasis unstyled text button (`styles.secondary` with no border/surface).
  - *Why it matters:* Violates `PRODUCT_PRINCIPLES.md` ("Offer the core tools without an account"). Practitioners—especially older users—should enter Today seamlessly or see local guest practice presented as an equal, welcoming first-class choice.
- **P0-2: React JSX `class` attribute bug on Dedication screen**
  - *Location:* `apps/web/src/main.jsx:183`
  - *Issue:* `<p class="footer-credit">` uses HTML `class` instead of React `className`.
  - *Why it matters:* Triggers React runtime console warnings and prevents styling hooks on the attribution credit.
- **P0-3: Unstyled native controls & broken contrast in Web forms and FloatingPlayer**
  - *Location:* `apps/web/src/style.css:101-148`, `Lotus.jsx:88-112`, `PdfReader.jsx:92-112`, `BookShelf.jsx:38-54`, `DhammaPlayer.jsx:38-42`, `FacebookAccount.jsx:20-23`
  - *Issue:* Inputs, selects, textareas, and secondary buttons inside `.merit`, `.book-reader`, `.book-shelf`, and `.facebook-account` receive no border/padding/background tokens, falling back to browser defaults. In `.floating-talk` (`#252019` dark background), `+`, `−`, and `×` buttons have `border: 0` with no explicit `background` or `color`, relying on UA button chrome; `.talk-preview` uses default border styling.
  - *Why it matters:* Creates jarring visual inconsistency, insufficient padding for touch ergonomics, and unreliable contrast across browsers/WebViews.
- **P0-4: Active Meditation lacks distraction-free mode, visual progress, and accidental-stop guard**
  - *Location:* `apps/web/src/main.jsx:202-246`, `apps/mobile/App.tsx:311-339`
  - *Issue:* On Web, `<nav>` and `<FacebookAccount />` remain active and prominent while a session is running. Neither Web nor Mobile shows a calm elapsed/remaining visual indicator, and tapping `Stop` / `End and save` immediately ends the session with zero confirmation—risking accidental interruption of a long sit. Mobile also lacks the `Samatha` option, foreground bell cue/hint, and Today's total minutes.
  - *Why it matters:* Directly impacts the core contemplative experience ("Keep the active practice screen quiet, readable, and usable offline").
- **P0-5: WCAG 2.2 AA Accessibility gaps**
  - *Locations:* `apps/web/src/main.jsx`, `apps/web/src/style.css`, `apps/web/src/Lotus.jsx`, `apps/web/src/DhammaSearch.jsx`, `apps/web/src/DhammaPlayer.jsx`, `apps/api/admin.js`
  - *Issues:*
    1. No skip-to-main-content link in `apps/web/src/main.jsx`.
    2. Interactive borders `#E9DEC9` (`--line`) and `#BEAB93` have contrast ratios of ~1.3:1–2.0:1 on `#FAF6ED`, failing WCAG 1.4.11 Non-text Contrast (≥ 3:1 required for form field boundaries and interactive cards/buttons).
    3. Raw decorative emojis (`🪷` in `Lotus.jsx:82,103`, `▶` in `DhammaPlayer.jsx:42`) lack `aria-hidden="true"`, causing noisy screen-reader output.
    4. Inline checkboxes (`.bell`, `includeStreak`) and `<summary>` disclosures in `style.css:59,104` lack `min-height: 44px` touch targets.
    5. `DhammaSearch.jsx:30` opens external `sourceUrl` without clear external-link context or `rel="noopener noreferrer"` (`target="_blank"`), and `admin.js:138-140` omits `<html lang="en">` and semantic landmarks.
    6. `FloatingPlayer` (`DhammaPlayer.jsx:29-45`) lacks `Escape` key dismissal and focus management when opened.
- **P0-6: Merit presentation risks appearing like spiritual scoring / streak gamification**
  - *Location:* `apps/web/src/Lotus.jsx:81-86,102`, `apps/mobile/App.tsx:240-250`
  - *Issue:* `Current streak · N  Longest · M` sits prominently beneath the emblem, paired with a gold `.lotus-badge` pill. Meanwhile, Web never renders the 6 seed names (`Sīla`, `Paññā`, `Saddhā`, `Vīriya`, `Sati`, `Samādhi` — `.seeds` class in `style.css:100` is unused) and gives no explanation of how seeds carry over across days.
  - *Why it matters:* `PRD.md` and `PRODUCT_PRINCIPLES.md` explicitly warn against spiritual scoring, competitive progression, and guilt-inducing streak pressure, noting Merit terminology/progression requires careful framing as a quiet personal reflection aid.

### P1 — High-Impact Visual, Navigation, Burmese Typography & Usability Issues

- **P1-1: Fragmented palette and branding tokens across runtimes**
  - *Locations:* `apps/web/src/style.css` (`#faf6ed`, `#7d3e29`), `apps/web/public/information.css` (`#faf7ef`, `#4c422a`), `apps/mobile/App.tsx` (`#f8f4eb`, `#4a3d28`, `#b69451`), `apps/mobile/app.json:15` (`#E6F4FE` Expo default blue adaptive icon background), `apps/api/admin.js` (`#faf8f3`, `#40352a`).
  - *Impact:* Web, info pages, mobile, and admin feel like four loosely related drafts instead of one unified Dhamma Vijaya product.
- **P1-2: Burmese-first typography, register consistency, and glyph clipping risks**
  - *Locations:* `apps/web/src/copy.js`, `Lotus.jsx`, `BookShelf.jsx`, `PdfReader.jsx`, `DhammaPlayer.jsx`, `FacebookAccount.jsx`, `apps/mobile/App.tsx`, `AccountEntry.tsx`
  - *Issues:*
    1. Mixed Burmese registers: `copy.js` uses polite formal (`စတင်မည်`, `ရပ်မည်`), while components mix conversational (`သိမ်းမယ်`, `ပြန်စမ်းမယ်`, `ဖွင့်ကြည့်မယ်`, `ဆက်သုံးမယ်`).
    2. `DhammaPlayer.jsx:23` renders raw English `r.kind` (`channel`, `playlist`, `video`) directly inside Burmese `<option>` labels.
    3. Mobile `<Text>` styles omit explicit `lineHeight` on most labels (`styles.title`, `styles.option`, `styles.cardHeading`, `styles.muted`), risking vertical clipping of Myanmar upper/lower diacritics (`လုံးကြီးတင်`, `ဝဆွဲ`, stacked `ပါဌ်ဆင့်`) on Android/iOS.
    4. Mobile header `styles.title` (`ဓမ္မဝိဇယ`) and buttons risk crowding at `360px` width when `Account` + `English` sit beside the brand.
- **P1-3: Mobile navigation & thumb ergonomics**
  - *Locations:* `apps/web/src/main.jsx:202-206`, `apps/mobile/App.tsx:228-235`
  - *Issue:* Web places 4 tabs at the top below the header (`nav` wraps on smaller viewports). On mobile viewports (`< 768px`), a fixed bottom tab bar with clear inline SVG icons + labels is far easier to reach one-handed, while desktop (`≥ 768px`) keeps a clean top navigation bar. Expo currently only toggles `Today` / `Merit` and embeds `Journal` / `Dhamma` as non-interactive summary cards.
- **P1-4: Dhamma Library & Talks discovery friction**
  - *Locations:* `apps/web/src/DhammaSearch.jsx`, `BookShelf.jsx`, `DhammaPlayer.jsx`
  - *Issues:*
    1. `BookShelf.jsx:44-49` renders 55 books in a heavy dark brown (`#403429`) 3-column shelf with `border-bottom: .65rem ridge #a47a50`. On `360px`–`390px` screens, each column is ~90–100px wide, forcing long Burmese book titles to wrap across 5–8 lines and stretch row heights unevenly.
    2. Collection switching (`myanmar` / `english`) uses a `<select>` instead of segmented tabs, and there is no title filter for 55 books.
    3. `DhammaPlayer.jsx:22-23` puts 31 talks/playlists in a single native `<select>` dropdown instead of a scannable, searchable list.
    4. `DhammaSearch.jsx` places the teaching search (currently empty `catalog.json`) below 55 books with only a single-line status message.
- **P1-5: PDF Reader mobile reading comfort**
  - *Location:* `apps/web/src/PdfReader.jsx:91-113`
  - *Issue:* Reader toolbar is not sticky while scrolling tall zoomed pages; zoom uses a `<select>` rather than quick `− / 100% / +` controls; page-memory persistence (`localStorage`) is silent to the user; PDF load errors show plain text without a `Retry` or `Back` recovery path beside the alert.
- **P1-6: Journal readability (read-only preserved)**
  - *Location:* `apps/web/src/main.jsx:249-261`
  - *Issue:* Flat `<ul>` of every session with no grouping by calendar date (`localDay`), no daily total summary per day, no Samatha tag (even though `session.samatha` is stored in `main.jsx:138`), and no subtle visual distinction between completed sessions (`session.completed`) vs sessions ended early.
- **P1-7: Account data-boundary clarity & missing Legal/About links in Web app**
  - *Locations:* `apps/web/src/FacebookAccount.jsx`, `apps/web/src/main.jsx`, `apps/mobile/AccountEntry.tsx`
  - *Issues:*
    1. Web `<FacebookAccount />` appears inline above every tab's `<h1>`, competing with Today's practice entry point.
    2. Web does not explain that practice and Merit records stay in browser-origin `IndexedDB` and are **not** synced across devices or isolated per account on shared browsers.
    3. Neither Web nor Expo asks for confirmation before signing out.
    4. The main Web app has no footer links to `/about`, `/privacy`, or `/data-deletion`.

### P2 — Medium-Impact Polish, Performance & Platform Consistency

- **P2-1: Oversized 1.25 MB logo asset (`apps/web/public/images.png`)**
  - *Location:* `apps/web/src/main.jsx:176,194` (`images.png` is `1,257,749` bytes vs `icon-192.png` at `49,142` bytes).
  - *Impact:* Heavy download and decode cost on mobile data for a `48×48` header mark. (Verify visual equivalence/transparency before switching or optimizing.)
- **P2-2: Duration selection friction on Web (`<select>` vs presets)**
  - *Location:* `apps/web/src/main.jsx:227-234`
  - *Impact:* Preset duration chips (`5, 10, 15, 20, 30, 45, 60`) reduce tap count from 2+ interactions to 1 tap and match Expo's fast-start interaction pattern.
- **P2-3: FloatingPlayer mobile bottom clearance & responsiveness**
  - *Location:* `apps/web/src/DhammaPlayer.jsx:29-45`, `style.css:138-144`
  - *Impact:* Fixed `bottom` offset must clear any mobile bottom navigation bar and `env(safe-area-inset-bottom)`.
- **P2-4: Safe-area, Android WebView background color, and back navigation**
  - *Locations:* `apps/web/index.html:5`, `apps/android/src/org/dhammavijaya/demo/MainActivity.java:27,87-94`, `apps/mobile/App.tsx:210`
  - *Issues:* `MainActivity.java:27` hardcodes `#FAF6ED` (`rgb(250, 246, 237)`); `index.html` lacks `viewport-fit=cover` (verify interaction with API 35+ WebView insets); Android WebView has no `onBackPressed` / `OnBackInvokedCallback` integration if PDF reader or floating player is open; Expo `ScrollView` relies on `contentInsetAdjustmentBehavior="automatic"` (iOS) without explicit top/bottom safe-area handling for Android edge-to-edge.
- **P2-5: Catalog Admin visual clarity**
  - *Location:* `apps/api/admin.js:58-61,138-140,159-168`
  - *Impact:* Unstyled Google login page, plain-text validation error responses without a back link, and low-visibility `<small>` status labels make editorial review error-prone.

### P3 — Minor Polish & Future Enhancements

- **P3-1: Lotus export card typography & styling (`apps/web/src/lotusCard.js`)** — Uses generic `44px sans-serif`; can align with the warm ivory/lotus palette and Myanmar-friendly font stack while preserving exact `960×960` PNG output and Android bridge.
- **P3-2: Offline indicator consistency** — Web should surface a calm offline notice when `navigator.onLine === false` (matching Expo's cached catalog offline hint), reminding users that timers/Journal/Merit work offline while remote books and YouTube talks require connectivity.
- **P3-3: Device-local language preference persistence** — Saving selected `'my' | 'en'` in `localStorage` (Web) / SQLite (Expo) prevents resetting back to Burmese on every reload for English-preferring family members.

---

## 4. Functional Regression Guardrails

All UI/UX refinements **must** preserve these technical contracts:

1. **Android WebView Lotus Bridge (`MainActivity.java:53`):** `evaluateJavascript("document.querySelector('.lotus-preview canvas')?.toDataURL('image/png').split(',')[1]", ...)` requires the exact `.lotus-preview` container wrapping a `<canvas>` whenever lotus export/share is triggered.
2. **Android WebView Asset MIME Map (`MainActivity.java:152-159`):** Only `.js`, `.mjs`, `.css`, `.jpg`, `.png`, `.webmanifest` are mapped; all other extensions default to `text/html`. Prefer inline JSX/SVG icons rather than external `.svg` files, and update `MainActivity.java` only if any new static font/asset format is introduced.
3. **Service Worker Precache (`apps/web/vite.config.js:12-27`):** `publicFiles` is an explicit allowlist; any new static asset in `apps/web/public` must be registered there to work offline.
4. **Shared Business Logic & Storage Keys:**
   - Preserve `packages/shared/src/{practice,lotus,catalog,api,storage}.ts` calculations and rules untouched.
   - Preserve Web IndexedDB (`dhamma-vijaya`, store `practice`, key `state`), `localStorage` (`dhamma-reader-page:<book.id>`), and Expo SQLite keys (`practice`, `practice:<accountId>`).
   - Preserve OAuth PKCE flows, session cookies/Bearer tokens, `CatalogAdmin` R2 head checks, CSP headers, and `admin.js` SQL queries.

---

## 5. Religious Terminology & Editorial Review Flags

Per Section 7 of the specification, the following copy and cultural items are flagged for human/teacher/editorial review before public launch:

1. **Burmese Register Unification:** Decide between polite formal endings (`သိမ်းမည်`, `ပြန်စမ်းမည်`, `ဖွင့်ကြည့်မည်`, `မျှဝေမည်`) and conversational endings (`သိမ်းမယ်`, `ပြန်စမ်းမယ်`). Current `copy.js` uses polite formal (`-မည်`), while `Lotus.jsx`, `BookShelf.jsx`, `PdfReader.jsx`, `DhammaPlayer.jsx`, `FacebookAccount.jsx`, and `apps/mobile` use conversational (`-မယ်`). Recommend unifying on polite formal (`-မည်`) for respectful Dhamma tone.
2. **Merit & Lotus Terminology (`PRD.md` alignment):** Review `ကုသိုလ်မျိုးစေ့` (Seeds of merit), `ကြာပန်းကြီး / ကြာပန်းငယ်` (Large/Small lotus), and `ဆက်တိုက်ရက်` (Consecutive days / streak) so the UI presents personal reflection without implying spiritual attainment or scoring.
3. **Six-Seed & Practice Labels:** Confirm Pali/Myanmar spellings and guidance wording for `သီလ (Sīla)`, `ပညာ (Paññā)`, `သဒ္ဓါ (Saddhā)`, `ဝီရိယ (Vīriya)`, `သတိ (Sati)`, `သမာဓိ (Samādhi)`, and the `သမထတရားထိုင်ခြင်း` (Samatha meditation) toggle.
4. **Dedication, Portrait & Emblem Clearances:** Confirm final attribution wording, Sayadaw U Pandita portrait authorization, DVY emblem authorization, and contribution credit (`CONTENT_GOVERNANCE.md`, `INVENTORY.md`).
