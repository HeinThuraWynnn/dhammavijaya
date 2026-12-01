# Dhamma Vijaya — Design System Specification (Phase 0)

This design system defines the shared visual language, WCAG 2.2 AA semantic tokens, Burmese-first typography rules, and UI primitives across Web/PWA (`apps/web`), Android WebView (`apps/android`), Expo Mobile (`apps/mobile`), static legal pages (`apps/web/public`), and Catalog Admin (`apps/api/admin.js`).

---

## 1. Visual Direction & Cultural Principles

- **Tone:** Buddhist contemplative simplicity, Burmese cultural warmth, editorial calm, generous whitespace, and subtle lotus-inspired structure.
- **Materials:** Unbleached parchment/ivory, warm teak/earth brown, muted temple gold (decorative only), and calm lotus-leaf green.
- **Brand Preservation:** Keep the original Dhamma Vijaya emblem (proportions, colors, meaning) and Sayadaw U Pandita's dedication portrait and attribution completely intact.
- **Explicit Exclusions:** No neon hues, heavy drop shadows, ubiquitous glassmorphism, hyper-rounded SaaS cards, confetti/celebration bursts, competitive rankings, or emoji icons in primary navigation.

---

## 2. Semantic Color Tokens (WCAG 2.2 AA Verified)

Shared token source of truth will live in `packages/shared/src/tokens.ts` for Expo and be mirrored as CSS custom properties in `apps/web/src/style.css` and `apps/web/public/information.css`.

### Light Contemplative Theme (`color-scheme: light`)

| Token | CSS Variable | Hex / Value | Role | Verified Contrast |
|---|---|---|---|---|
| `bgCanvas` | `--bg-canvas` | `#F8F5ED` | Primary warm ivory page background | Base surface |
| `bgSurface` | `--bg-surface` | `#FFFDF9` | Elevated paper cards, sheets, dialogs | Base card surface |
| `bgSubtle` | `--bg-subtle` | `#F1EADF` | Unselected pills, subtle list wells | — |
| `bgTint` | `--bg-tint` | `#EFE6D4` | Active navigation pill, selected setup option | — |
| `bgLotusTint` | `--bg-lotus-tint` | `#EDF2EA` | Calm completion & reflection tint | — |
| `bgOverlay` | `--bg-overlay` | `rgba(48, 42, 36, 0.45)` | Modal/dialog backdrop | — |
| `inkPrimary` | `--ink-primary` | `#302A24` | Headings, primary copy, active timer | **13.00:1** on Ivory / **13.94:1** on Paper (AAA) |
| `inkSecondary` | `--ink-secondary` | `#5E5347` | Supporting descriptions, metadata | **6.87:1** on Ivory / **7.37:1** on Paper (AA/AAA) |
| `inkMuted` | `--ink-muted` | `#6B5E4F` | Captions, timestamps, helper hints | **5.77:1** on Ivory (AA) |
| `inkInverse` | `--ink-inverse` | `#FFFDF9` | Text on solid primary/lotus buttons | **7.16:1+** on primary accents |
| `accentPrimary` | `--accent-primary` | `#74502F` | Deep earth brown — primary CTAs, active timer | **7.16:1** with white text / **6.58:1** on Ivory (AAA) |
| `accentWarm` | `--accent-warm` | `#8A623C` | Earth brown — links, secondary emphasis | **4.95:1** on Ivory (AA) |
| `accentLotus` | `--accent-lotus` | `#586B50` | Lotus green — active meditation/completed state | **5.30:1** on Ivory / **5.78:1** with white text (AA) |
| `accentLotusStrong` | `--accent-lotus-strong` | `#475940` | Deep lotus green — primary practice CTA hover/active | **6.96:1** on Ivory / **7.58:1** with white text (AAA) |
| `accentGoldDecorative` | `--accent-gold-decorative` | `#B58B45` | Muted gold — decorative rings, hairlines, borders ONLY | **2.86:1** on Ivory (**never use for text or sole state**) |
| `accentGoldText` | `--accent-gold-text` | `#7A5B1F` | Accessible temple gold — text/icons paired with gold border | **5.76:1** on Ivory (AA) |
| `borderSubtle` | `--border-subtle` | `#E2D8C7` | Structural card & list dividers (non-interactive) | — |
| `borderControl` | `--border-control` | `#8D7B66` | Interactive inputs, selects, checkboxes, secondary buttons | **3.74:1** on Ivory (passes WCAG 1.4.11 ≥ 3:1) |
| `statusDanger` | `--status-danger` | `#8B3A2B` | Error alerts, destructive confirmations | **7.04:1** on Ivory / **7.55:1** on Paper (AAA) |
| `focusRing` | `--focus-ring` | `#74502F` | `3px solid` outline with `3px` offset (`:focus-visible`) | **6.58:1** on Ivory |

> **Accessibility Rule:** Because `#B58B45` (Muted Gold) has `2.86:1` contrast against `#F8F5ED`, it is strictly reserved for decorative rings/dividers paired with `#302A24` / `#7A5B1F` text and clear non-color indicators (checkmarks, labels, borders).

---

## 3. Burmese-First Typography

### Font Stacks
- **UI & Body (`--font-sans`):** `"Noto Sans Myanmar", "Pyidaungsu", "Myanmar Sangam MN", system-ui, -apple-system, sans-serif`
- **Editorial Display (`--font-serif`):** `"Noto Serif Myanmar", "Georgia", "Times New Roman", serif`
- **Timer Numerals:** `font-variant-numeric: lining-nums tabular-nums` (`fontVariant: ['tabular-nums']` in React Native) so digits never jitter horizontally while counting down.
- **Asset Note:** Currently no font files are bundled. System Unicode stacks will be enforced consistently across Web and Expo first; bundling a lightweight OFL-licensed Myanmar font subset can be evaluated separately after checking Service Worker cache budgets and `MainActivity.java` MIME support.

### Myanmar Script Safeguards
1. **Generous Line Height:**
   - Web body: `line-height: 1.8` (`:lang(my)`) and `1.65` (`:lang(en)`).
   - Web headings (`h1`, `h2`, `h3`): `line-height: 1.45` (`:lang(my)`), `1.25` (`:lang(en)`).
   - Expo Mobile `<Text>`: explicitly set `lineHeight` on every text style (`fontSize * 1.65`–`1.8` for Burmese UI labels/body, `>= fontSize * 1.4` for headings) to prevent clipping of tall stacked subscripts (`ပါဌ်ဆင့်`) and upper vowel marks (`လုံးကြီးတင်`, `သေးသေးတင်`).
2. **Zero Letter Spacing on Myanmar:** Strictly `letter-spacing: 0` everywhere on Myanmar text. Positive tracking breaks Burmese ligatures and medial positioning.
3. **No Truncation of Primary Labels:** Avoid `white-space: nowrap; text-overflow: ellipsis` on navigation tabs, headings, book titles, or form labels. Allow natural wrapping with `overflow-wrap: break-word` (`anywhere` only for URLs/IDs).
4. **Mixed Script Alignment:** Ensure inline Pali (`Sīla`, `Paññā`) and English terms share baseline comfort with Myanmar script (`font-synthesis: none`).

### Type Scale Tokens

| Token | Web Size | Mobile (RN) Size | Line Height (MY / EN) | Weight | Usage |
|---|---|---|---|---|---|
| `displayTimer` | `clamp(3.25rem, 14vw, 5.25rem)` | `54` | `1.15` | `400` (`300` RN) | Active/setup countdown clock |
| `h1` | `clamp(1.5rem, 4.5vw, 2.15rem)` | `24` | `1.45 / 1.25` | `700` (`600` EN serif) | Screen titles |
| `h2` | `clamp(1.2rem, 3vw, 1.5rem)` | `19` | `1.45 / 1.3` | `700` | Section & card group headings |
| `h3` | `1.0625rem` (`17px`) | `16` | `1.5 / 1.35` | `600` | Card headings |
| `body` | `1rem` (`16px`) | `15` | `1.8 / 1.65` | `400` | Primary reading & body copy |
| `bodySmall` | `0.9375rem` (`15px`) | `14` | `1.75 / 1.55` | `400` | Secondary descriptions, log items |
| `caption` | `0.875rem` (`14px`) | `13` | `1.65 / 1.45` | `400–600` | Hints, timestamps, metadata (min readable size for older users) |

---

## 4. Spacing, Radii, Elevation, Icons, Touch Targets, Motion & Safe Areas

- **Spacing Scale (4px base):** `4px` (`space-1`), `8px` (`space-2`), `12px` (`space-3`), `16px` (`space-4`), `20px` (`space-5`), `24px` (`space-6`), `32px` (`space-8`), `40px` (`space-10`), `48px` (`space-12`).
- **Border Radii (Modest & Editorial):**
  - `radius-sm`: `6px` (checkboxes, subtle tags)
  - `radius-md`: `10px` (inputs, buttons, segmented controls)
  - `radius-lg`: `14px` (panels, cards, bottom sheets)
  - `radius-xl`: `20px` (dedication portrait frame, featured practice card)
  - `radius-pill`: `999px` (duration pills, status chips)
- **Elevation:**
  - Default surface: Flat `1px solid var(--border-subtle)` (zero box-shadow).
  - Floating player / modal dialog: `0 8px 28px rgba(48, 42, 36, 0.14)` (`shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 4` on RN).
- **Icons:** Inline SVG icons (`16px` small inline, `20px` nav/buttons, `24px` section accents; `1.75px` stroke width, rounded caps/joins, `aria-hidden="true"`) on Web (zero external `.svg` asset dependencies to respect Android WebView MIME constraints). Matching minimal SVG icons via `react-native-svg` on Expo.
- **Touch Targets:** Minimum `44×44px` on all interactive controls (buttons, tabs, checkboxes, `<summary>`, close buttons, page navigation). Primary CTAs and bottom tabs use `48×48px` (`min-height: 3rem`).
- **Motion:**
  - Micro interactions: `150ms ease-out`
  - Screen/tab transitions & dialogs: `220ms ease-out`
  - Lotus petal illumination: `450ms ease-out`
  - **Reduced Motion:** Wrap all transitions/animations in `@media (prefers-reduced-motion: reduce) { transition: none; animation: none; }` on Web and respect `AccessibilityInfo.isReduceMotionEnabled()` in Expo.
- **Responsive Breakpoints (Web):**
  - Compact phone: `< 400px` (verified at `360×800` and `390×844`)
  - Large phone: `400px – 767px` (verified at `430×932`) — uses sticky mobile bottom navigation bar
  - Tablet / Desktop: `≥ 768px` (verified at `768×1024` and `1440×900`) — uses quiet horizontal top navigation bar, centered container `max-width: 52rem` (`832px`)
- **Safe Areas:**
  - Web/PWA: `viewport-fit=cover` + `padding-bottom` accommodating `env(safe-area-inset-bottom)` on mobile bottom nav and floating player.
  - Android WebView: Preserves `MainActivity.java` API 35+ system bar & display cutout insets.
  - Expo Mobile: Explicit safe-area top/bottom container handling for both iOS and Android edge-to-edge screens.

---

## 5. Reusable UI Primitives

Lightweight, dependency-free primitives shared conceptually across `apps/web/src/ui.jsx` + `style.css` and `apps/mobile` components:

1. **`Button`:** Variants `primary` (`#74502F` Earth Brown), `practice` (`#475940` Lotus Green for meditation start/active), `secondary` (Paper fill + `1px solid #8D7B66`), `ghost` (minimal text action with `44px` hit box), `danger-subtle` (`#8B3A2B` outline/text for ending session early or sign-out confirmation).
2. **`Navigation`:**
   - Web `< 768px`: Fixed bottom tab bar (`Today`, `Merit`, `Dhamma`, `Journal`) with inline SVG icon + clear non-truncated Burmese/English label, `aria-current="page"`, hidden/dimmed during active meditation.
   - Web `≥ 768px`: Clean horizontal tab bar below header.
   - Expo: Clean bottom tab bar (`Today`, `Merit`, plus clean summary sheets/views if extended in scope without altering core logic).
3. **`ScreenHeader`:** Compact brand mark + bilingual app name, language toggle (`English` / `မြန်မာ`), and quiet Account button (opens Account dialog/sheet).
4. **`Card` / `Panel`:** Warm `#FFFDF9` surface, `1px solid #E2D8C7` border, `14px` radius, responsive padding `16px–28px`.
5. **`FormField`:** Unified styled `<input>`, `<select>`, `<textarea>`, radio cards, and `44px`-target checkbox rows with `#8D7B66` borders and `3px` `:focus-visible` outline.
6. **`Dialog` / `Sheet`:** Native `<dialog>` (`showModal()`, light-dismiss backdrop click, Escape handling) on Web; React Native `Modal` on Expo. Used for:
   - Stop Active Meditation Confirmation
   - Account & Data Boundary Info
   - Sign-Out Confirmation
   - Lotus Card Preview (must preserve `.lotus-preview` + `<canvas>` inside the DOM when open for Android WebView bridge!)
7. **`SegmentedControl`:** Accessible `radiogroup` / button-group (`aria-pressed` or `role="radio"`) for Sitting/Walking, Myanmar/English collections, and Merit activity types.
8. **`StateBlocks`:** Consistent `LoadingState` (calm status text/pulse), `EmptyState` (icon + truthful message + optional action), `ErrorState` (`role="alert"` + Retry CTA), `OfflineBanner` (calm neutral notice when offline), and `StatusToast` (`role="status"` / `accessibilityLiveRegion="polite"`).
