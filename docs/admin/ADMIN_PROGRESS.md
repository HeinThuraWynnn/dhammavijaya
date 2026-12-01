# Dhamma Vijaya Studio — Admin UI/UX Progress & Handoff

**Last Updated:** 2 December 2026 (`Asia/Bangkok`)
**Status:** Phases A0–A4 Implemented and Verified

---

## 1. Summary of Implemented Architecture

Both **Local Vite Admin** (`apps/api/local.js`) and **Cloudflare Worker Admin** (`apps/api/worker.js` -> `apps/api/admin.js`) now share a unified, server-rendered **Dhamma Vijaya Studio** (`CONTENT STUDIO`) shell and view layer with progressive client enhancement (`apps/web/public/admin-books.js`).

### Design System & Visual Alignment
- **Surface & Ink Tokens:** Warm ivory canvas (`#F8F5ED`), paper cards and sidebar (`#FFFDF9`), earth brown primary CTA (`#74502F`), primary ink (`#302A24`), secondary/muted brown (`#5E5347`, `#6B5E4F`), lotus green published indicator (`#586B50` / `#EDF2EA`), warning/preview pill (`#F2E8D4`), selected nav (`#EFE6D7`), subtle border (`#E3DBCE`), and WCAG 1.4.11 control border (`#8D7B66`).
- **Brand Identity:** Uses the original Dhamma Vijaya emblem (`/icon-192.png` and `/favicon.png`) in the sidebar and login screen.
- **Typography & Accessibility:** Burmese-safe font stack, `line-height: 1.8` and `letter-spacing: 0` under `:lang(my)`, semantic landmarks, skip link, `:focus-visible` outlines, `prefers-reduced-motion` support, responsive card tables (`<= 720px`), and an accessible mobile navigation drawer (`< 1024px`).

---

## 2. Implemented Capabilities vs. Unsupported Modules

### Implemented Routes & Controls
- **`GET /admin` (Overview):**
  - Displays real catalog metrics: `Book records` (with published/preview counts), `Talk sources` (with published/draft counts), `Teachings` (from `content/teachings/catalog.json`), and `Review queue` (`—` / `Not tracked` because editorial review queues are not stored in the schema).
  - `+ Add content` menu links to `/admin/books/new` and `/admin/talks/new`.
  - `Content readiness` provides working search, type filter, and publication-status filter across Myanmar books, English books, and YouTube sources without misrepresenting publication status as copyright clearance.
  - `Release readiness` expands to display real publication counts, storage verification summary, teachings catalog count, runtime configuration, and an honest `Unavailable · Not stored in catalog schema` notice for editorial clearance evidence.
- **`GET /admin/books`, `/admin/books/new`, `/admin/books/:id` (Book Library & Editor):**
  - Search, language filter (`myanmar`/`english`), publication-status filter (`published`/`preview`/`draft`), and sorting (`position`/`number`/`title`/`status`).
  - Two-column editor preserving all existing `POST /admin/books` validation, binary PDF/EPUB signature checks, 150 MiB limit, optimistic concurrency check, and R2/disk existence verification on publish.
  - Live per-book storage verification (`PDF verified in storage` vs `PDF missing in storage`) and explicit `Save as draft` + unsaved-changes (`beforeunload`) protection.
- **`GET /admin/books/:id/pdf` (Authenticated Admin PDF Preview):**
  - Streams `draft`, `preview`, or `published` PDFs for authenticated administrators (`Cache-Control: no-store`, `frame-ancestors 'self'`), supporting both new-tab open and click-to-load inline preview without altering public `/api/v1/books/:id/pdf` visibility rules.
- **`GET /admin/talks`, `/admin/talks/new`, `/admin/talks/:id` (Dhamma Talks Library & Editor):**
  - Search, source-type distinction (`channel`/`playlist`/`video`), publication-status filter, sorting, derived YouTube URLs, external open links, and click-to-load `youtube-nocookie.com` preview (never autoplays; new talks default to `draft`).
- **Authentication & Sign-out (`POST /admin/login`, `POST /admin/logout`):**
  - Local mode (`apps/api/local.js`) resolves `LOCAL_ADMIN_PASSWORD` from shell env or `.dev.vars` (`.dev.vars.example` template), enforces direct loopback without proxy forwarded headers, renders an accessible bilingual password login form with show/hide toggle, rate-limits failed logins, and issues `HttpOnly` `dv_local_admin_session` cookies invalidated on `POST /admin/logout`.
  - Production Worker mode (`apps/api/admin.js`) explicitly disables local password auth, enforces Cloudflare Access RS256 JWT verification (`ADMIN_ACCESS_ISSUER`, `ADMIN_ACCESS_AUD`, `ADMIN_EMAILS`) or owner Google OAuth (`ADMIN_GOOGLE_EMAIL`), and rejects unauthenticated subroutes/APIs with `403`. See [`docs/ADMIN_AUTHENTICATION.md`](../ADMIN_AUTHENTICATION.md).
- **Language Switch (`EN` / `MM`):**
  - Preserves path and query parameters via `?lang=en` / `?lang=my` and translates Studio navigation, labels, statuses, and headers.

### Unsupported Modules (Marked as Non-Interactive Roadmap Entries)
The following sidebar entries from the reference layout have no backing database tables or backend APIs in the current schema and are intentionally rendered as non-interactive `Roadmap` items rather than fake pages:
1. `Review queue` (Workspace) — editorial review states and reviewer assignments are not in D1/SQLite yet.
2. `Dhamma teachings` (Content) — `content/teachings/catalog.json` is currently a static repository file (`0` records) with no admin write API.
3. `Media & files` (Content) — PDF/EPUB files are managed per-record inside Book library; no standalone R2 bucket browser exists.
4. `Users & access` (Management) — admin access is configured via `ADMIN_GOOGLE_EMAIL` or Cloudflare Access `ADMIN_EMAILS`.
5. `Audit log` (Management) — catalog save events are emitted to Worker logs (`console.info`), not persisted to a queryable audit table.
6. `System settings` (Management) — configuration lives in `wrangler.jsonc` and Worker environment secrets/variables.

---

## 3. Changed & Added Files

- `apps/api/admin-ui.js` (created) — Design tokens, CSS, outline icons, bilingual copy, shell, login screen.
- `apps/api/admin-views.js` (created) — Overview, Book library, Book editor, Dhamma talks library, Talk editor renderers.
- `apps/api/admin.js` (modified) — Multi-route `/admin/*` router, admin PDF preview, logout, teachings count, refined login/auth handling.
- `apps/api/accounts.js` (modified) — Exported `clearAdminSession` helper for `POST /admin/logout`.
- `apps/api/local.js` (modified) — Full-file `BOOKS.get` support, `ArrayBuffer` binary response forwarding, styled 401/403 pages, local environment metadata.
- `apps/web/public/admin-books.js` (modified) — Mobile drawer, `+ Add content` menu, auto-filter, dirty form guard, draft submit, inline PDF/YouTube click-to-load previews, upload handler updates.
- `apps/api/test/admin.test.js` (modified) — Expanded integration tests for Overview, Book/Talk listings and editors, XSS escaping, admin PDF preview, Burmese UI, Worker Google login/denied/ordinary-user denial/logout.
- `docs/admin/qa/*.png` (created) — Visual QA screenshot evidence across viewports and screens.
- `docs/admin/ADMIN_PROGRESS.md` (created) — This handoff document.

---

## 4. Verification Results

All checks below ran after the final code edit:
- `node --test packages/shared/test/*.test.js apps/api/test/mobile-signup.test.js`: **13 / 13 passed** (`0` failed).
- `node --test apps/api/test/admin.test.js`: **2 / 2 passed** (`0` failed; executed outside sandbox due to loopback `127.0.0.1` bind restriction).
- `tsc -p packages/shared/tsconfig.json --noEmit` and `tsc -p apps/mobile/tsconfig.json --noEmit`: **Passed** (`0` errors).
- `eslint -c apps/mobile/eslint.config.js apps/mobile/*.ts apps/mobile/*.tsx`: **Passed** (`0` errors, `0` warnings).
- `vite build apps/web`: **Passed** (`dist/` and `sw.js` built cleanly).
- `wrangler deploy --dry-run`: **Passed** (Worker bundle compiled cleanly at `152.03 KiB` / gzip `34.72 KiB` with `content/teachings/catalog.json` bundled).

### Visual & Responsive QA (`docs/admin/qa/`)
Verified in headless Google Chrome across `1440×900`, `1280×800`, `1024×768`, `768×1024`, and `390×844` with zero horizontal overflow (`scrollWidth === innerWidth`) and loaded emblem assets:
- Worker login & denied state (`01-admin-login-1440x900.png`, `02-admin-login-denied-1440x900.png`)
- Overview desktop/tablet/mobile & interactive states (`03`–`08`, `10-overview-myanmar-1440x900.png`)
- Mobile navigation drawer (`09-mobile-drawer-390x844.png`)
- Book library & Book editor (`11-book-library-1440x900.png`, `12-book-library-390x844.png`, `13-book-editor-1440x900.png`)
- Dhamma talks library & Talk editor (`14-talks-library-1440x900.png`, `15-talk-editor-1440x900.png`)

Visual defects found during first screenshot pass and fixed:
1. Mobile drawer horizontal viewport panning on focus (`focus({ preventScroll: true })` + `visibility: hidden` when closed + `overflow-x: clip`).
2. `Content readiness` table overflow on `390×844` (switched to `.responsive-table` card layout and full-width mobile filter selects).
3. Sidebar `Dhamma teachings` wrapping onto two lines and Talk table `Actions` wrapping (`256px` sidebar + `white-space: nowrap` on `.row-actions`).
