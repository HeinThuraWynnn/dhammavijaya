# Dhamma Vijaya — UI/UX Implementation Plan (Phase 0)

This plan structures the UI/UX refinement into six controlled phases while preserving all existing timer, storage, auth, PDF, YouTube, and catalog-governance behavior.

> **Pre-Phase 1 Gate:** Wait for user approval of Phase 0 deliverables and editorial decisions. If Chrome remote debugging (`chrome://inspect/#remote-debugging`) is active before Phase 1 begins, capture baseline screenshots of the unmodified preview first.

---

## Phase 1 — Design Foundation (Shared Tokens, Web + Expo Primitives, Navigation)

**Goal:** Establish a single contemplative visual identity and accessible layout foundation across Web/PWA, Expo Mobile, and static info styles.

1. **Shared Tokens (`packages/shared`):**
   - Create `packages/shared/src/tokens.ts` exporting `colors`, `typography`, `spacing`, `radii`, and `motion` constants matching `docs/DESIGN_SYSTEM.md`, and re-export via `packages/shared/src/index.ts`.
   - Update `apps/mobile/app.json` (`adaptiveIcon.backgroundColor` from `#E6F4FE` to `#F8F5ED`).
2. **Web Foundation (`apps/web`):**
   - Consult `modern-web-guidance` for native `<dialog>` light-dismiss, responsive navigation, and accessible form controls before authoring Web primitives.
   - Add `viewport-fit=cover` and updated `theme-color` (`#F8F5ED`) in `apps/web/index.html` and `apps/web/public/manifest.webmanifest`.
   - Refactor `apps/web/src/style.css` around `--bg-*`, `--ink-*`, `--accent-*`, `--border-*`, `--space-*`, `--radius-*` tokens with WCAG 2.2 AA contrast (`#8D7B66` interactive borders, `:focus-visible` ring, `prefers-reduced-motion`).
   - Add `apps/web/src/Icons.jsx` (inline SVG icons — zero `.svg` file requests, preserving Android WebView MIME compatibility).
   - Add `apps/web/src/ui.jsx` (`Dialog`, `SegmentedControl`, `StateBlock`, `OfflineBanner`).
   - Fix `class="footer-credit"` → `className="footer-credit"` in `apps/web/src/main.jsx:183`.
   - Add skip-to-main link, responsive bottom tab bar (`< 768px`) / top tab bar (`≥ 768px`), and quiet footer linking `/about`, `/privacy`, `/data-deletion`.
   - Audit `images.png` (1.25 MB) vs `icon-192.png` (49 KB) for small `48×48` / `54×54` logo usage (switch only if visually identical and approved).
3. **Expo Mobile Foundation (`apps/mobile`):**
   - Apply `@repo/shared` tokens across `App.tsx` and `AccountEntry.tsx`, adding explicit `lineHeight` on every Burmese `<Text>` style and safe-area padding for both iOS and Android.
   - Replace cramped header layout so brand, Account trigger, and language switch fit comfortably at `360px` width.

---

## Phase 2 — Core Practice (Dedication, Today, Setup, Active Meditation, Journal)

**Goal:** Make Today an effortless, calm entry point and transform Active Meditation into a distraction-free contemplative space.

1. **Dedication (`apps/web/src/main.jsx`, `apps/mobile/AccountEntry.tsx`):**
   - Preserve exact 3-second timing and recurrence.
   - Refine portrait framing (`radius-xl`, subtle `#E2D8C7` hairline), emblem placement, bilingual typography hierarchy, attribution credit styling, and safe-area vertical centering.
2. **Today & Meditation Setup (`apps/web/src/main.jsx`, `apps/mobile/App.tsx`):**
   - Move inline `<FacebookAccount />` out of the Today main stack into the header/account dialog so Today opens directly to practice.
   - Keep Today's overview calm: daily practice summary, quick links to Journal and Dhamma, clear Sitting/Walking segmented selector, single-tap preset duration pills (`5, 10, 15, 20, 30, 45, 60` min), optional Samatha classification (Web; keep Mobile logic unchanged unless parity is requested), and accessible bell toggle + foreground hint.
   - Unify Burmese copy register (pending editorial approval in Phase 0 review) and persist optional language preference locally.
3. **Active Meditation & Completion:**
   - Dim/hide navigation tabs and account chrome during an active session so only the posture label, large tabular-nums countdown, subtle SVG progress ring (reduced-motion safe), and End Session action remain visible.
   - Add a calm confirmation `<dialog>` / `Modal` before ending an active session early so accidental taps do not interrupt meditation.
   - Display a calm lotus-tinted completion card preserving exact `reconcile`, `finish`, `BroadcastChannel`, IndexedDB, SQLite, and 528 Hz foreground bell logic.
4. **Journal (`apps/web/src/main.jsx`, read-only preserved):**
   - Group practice history by `localDay` with daily total minutes per date header.
   - Show clear posture labels (Sitting, Walking, Samatha badge when `session.samatha` is true) and subtle completed vs ended-early status without adding notes or editing.
   - Provide a calm empty state guiding back to Today.

---

## Phase 3 — Merit (Lotus Reflection Experience)

**Goal:** Present the six-seed lotus system clearly as a peaceful personal reflection aid without competitive gamification.

1. **Terminology & Framing (`apps/web/src/Lotus.jsx`, `apps/mobile/App.tsx`):**
   - Soften streak/trophy prominence (move consecutive-day note to secondary reflection context rather than a headline score; avoid competitive framing).
   - Display all 6 seed names (`Sīla`, `Paññā`, `Saddhā`, `Vīriya`, `Sati`, `Samādhi`) with accessible non-color indicators (`✓` + border + label) on both Web and Expo.
   - Add a concise collapsible "How seeds & lotuses work" explanation covering multi-day carry-over and the 10-minute sitting/Samatha seed rule (`packages/shared/src/lotus.ts` untouched).
2. **Form & History Polish:**
   - Style activity selector as a clear segmented control, precept count (`5` / `8`) and offering type (`Water`, `Lamp`, `Flowers`, `Meal`, `Other`) as accessible pill/radio groups, and style all text inputs/textareas with `44px+` touch targets and `#8D7B66` borders.
   - Refine private activity log and earned lotus list readability.
3. **Lotus Card Preview & Android Bridge (`apps/web/src/Lotus.jsx`, `lotusCard.js`):**
   - Present the lotus card preview inside a clean `Dialog` while **strictly preserving `.lotus-preview canvas` in the DOM** so `MainActivity.java` `evaluateJavascript` export/share continues working identically.
   - Refine `lotusCard.js` typography and warm ivory/lotus colors while maintaining `960×960` PNG generation.

---

## Phase 4 — Dhamma (Library, Search, PDF Reader, Dhamma Talks)

**Goal:** Create an editorial reading and listening experience across 55 books, 31 talk sources, and the teaching search catalog.

1. **Dhamma Organization (`apps/web/src/DhammaSearch.jsx`):**
   - Organize Dhamma into clear sub-tabs or jump navigation (`Books`, `Talks`, `Teachings Search`) so teaching search is not buried beneath 55 books.
   - Keep `catalog.json` empty-state truthful and clearly explain that only source-verified, teacher-reviewed teachings appear there; add `target="_blank" rel="noopener noreferrer"` and clear external-link indicator on `sourceUrl`.
2. **Book Shelf (`apps/web/src/BookShelf.jsx`):**
   - Replace collection `<select>` with segmented tabs (`မြန်မာ` / `English`) and add a lightweight client-side title filter input.
   - Replace the cramped dark `#403429` 3-column ridge grid with a warm-parchment editorial book grid/list (`1` column at `360px`, `2` columns on larger phones/tablets, `3` columns on desktop) where long Burmese titles wrap naturally without cramping.
   - Style the local device PDF picker as an accessible secondary button wrapping the `<input type="file">` (preserving Android WebView `onShowFileChooser`).
3. **PDF Reader (`apps/web/src/PdfReader.jsx`):**
   - Make reading toolbar sticky and ergonomic on small screens: `Back` button, `Prev / Page X of N / Next`, `− / 100% / +` zoom buttons (preserving `1x`, `1.5x`, `2x` or smooth increments), and a subtle "Page remembered on device" hint.
   - Add a `Retry` button on PDF load error alongside `Back to books`; polish the collapsible chapter-reflection form.
4. **Dhamma Talks & Floating Player (`apps/web/src/DhammaPlayer.jsx`):**
   - Replace the 31-entry `<select>` with a clean, filterable list showing localized Burmese labels (`ချန်နယ်`, `စာရင်း`, `ဗီဒီယို`) instead of raw English `kind`.
   - Preserve explicit-play behavior (no autoplay); style `FloatingPlayer` resize/close/play buttons with accessible contrast, `Escape` key closing, and bottom clearance above mobile bottom nav.

---

## Phase 5 — Account, Legal Pages & Safe Admin Presentation

**Goal:** Clarify local-only vs account data boundaries and unify secondary surfaces.

1. **Web Account Dialog (`apps/web/src/FacebookAccount.jsx`, `main.jsx`):**
   - Present account status and optional Google/Facebook sign-in in a calm header trigger + `<dialog>` rather than an inline banner above Today.
   - Explicitly explain that practice, Journal, and Merit history remain in this browser on this device (not synced across devices and shared if another person signs in on the same browser).
   - Add sign-out confirmation before submitting `/api/v1/auth/logout`.
2. **Expo Entry (`apps/mobile/AccountEntry.tsx`):**
   - Elevate `Continue without account` / Guest entry to a clear, friction-free primary-level option alongside optional Google/Facebook sign-in; preserve per-account SQLite isolation and PKCE OAuth; add sign-out confirmation.
3. **About, Privacy, Data Deletion (`apps/web/public/information.css` & HTML):**
   - Align `information.css` with Design System tokens (`#F8F5ED`, `#302A24`, `#74502F`, Myanmar-first line-height, focus rings) without altering any legal text or commitments.
4. **Catalog Admin (`apps/api/admin.js`):**
   - Safe HTML/CSS polish only: match warm ivory/paper palette, add `<html lang="en">` and clean styling to the Google sign-in page (`L138–140`), style status badges (`draft`, `preview`, `published`) with distinct text + borders, and add a back link on validation error pages — leaving auth, CSP, R2 checks, and D1 queries completely untouched.

---

## Phase 6 — Platform QA & Final Verification

**Goal:** Verify every runtime, viewport, script, accessibility criterion, and regression guardrail.

1. Run automated checks: `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm build:mobile`, and Expo lint (`apps/mobile`).
2. Verify Web/PWA in browser automation across all 5 target viewports (`360×800`, `390×844`, `430×932`, `768×1024`, `1440×900`) in both Burmese and English, capturing after screenshots for comparison.
3. Verify offline Service Worker reload (`pnpm preview` -> online once -> offline reload), PDF opening/page memory, Lotus export/Android `.lotus-preview canvas` bridge, and explicit YouTube play behavior.
4. Verify WCAG 2.2 AA checklist (contrast, `:focus-visible`, keyboard navigation, `Escape` on dialogs/player, `44px+` touch targets, `prefers-reduced-motion`, non-color state cues).
5. Update `docs/UI_UX_PROGRESS.md` with final evidence, changed files, and any remaining platform limitations (e.g., physical device verification).
