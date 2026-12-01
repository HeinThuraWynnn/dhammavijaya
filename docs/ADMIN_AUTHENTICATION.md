# Dhamma Vijaya Content Studio — Admin Authentication Architecture & Runbook

**Last Updated:** 2 December 2026 (`Asia/Bangkok`)

## 1. Root Cause Summary (Local Studio Lockout)

Previously, visiting `/admin` during local development displayed:

> `"Local admin requires a loopback connection and LOCAL_ADMIN_PASSWORD."`

Two issues caused this failure:
1. **Missing environment loading:** `apps/api/local.js` read `process.env.LOCAL_ADMIN_PASSWORD` directly without loading `.dev.vars`, `.env.local`, or `.env`, and no `.dev.vars.example` template or `.gitignore` rule for `.dev.vars` existed.
2. **No HTML login form in local mode:** `localAdmin` previously relied on HTTP Basic Auth (`401` + `WWW-Authenticate: Basic`) rather than an accessible form-based session flow, and `admin-ui.js` only rendered a Google OAuth button (`showGoogle`). Additionally, Vite defaulted to binding `localhost` (`::1`) only without explicit `127.0.0.1` binding.

## 2. Authentication Architecture

Dhamma Vijaya strictly separates **local development** authentication (`apps/api/local.js`) from **production Worker** authentication (`apps/api/admin.js` + `apps/api/accounts.js`).

### Local Development (`apps/api/local.js`)
- **Entry points:** Mounted only in Vite `configureServer` and `configurePreviewServer` (`apps/web/vite.config.js`), bound to loopback `127.0.0.1`.
- **Credential loading:** `resolveLocalAdminPassword()` resolves `LOCAL_ADMIN_PASSWORD` from explicit shell `process.env` first, then `.dev.vars` (gitignored), `.env.local`, `.env`, or `apps/web/.env.local`. Empty/whitespace-only values are rejected.
- **Direct loopback enforcement:** `isDirectLoopbackRequest()` requires:
  - `Host` matching `localhost`, `127.0.0.1`, or `[::1]` (optional port)
  - `req.socket.remoteAddress` in `127.0.0.1`, `::1`, or `::ffff:127.0.0.1`
  - Absence of proxy-forwarded headers (`x-forwarded-for`, `x-forwarded-host`, `x-real-ip`, `forwarded`)
  - Non-loopback or proxied requests receive `403 Forbidden` with no setup details or password form.
- **Configuration vs credential errors:** Missing `LOCAL_ADMIN_PASSWORD` on a verified loopback connection returns `503 Service Unavailable` with a concise dev-only setup notice pointing to `.dev.vars.example` -> `.dev.vars`.
- **Session & CSRF security:**
  - `POST /admin/login` verifies `Origin === requestOrigin`, rate-limits failed attempts (5 failures per 60 seconds -> `429`), compares SHA-256 digests with `timingSafeEqual`, and sets an `HttpOnly; SameSite=Lax; Path=/admin` session cookie (`dv_local_admin_session`) backed by SHA-256-hashed 32-byte random tokens in memory (8-hour TTL).
  - `POST /admin/logout` verifies `Origin`, deletes the server-side session hash, clears the cookie (`Max-Age=0`), and redirects to `/admin?signed_out=1`.
  - Unauthenticated requests to `/admin/books`, `/admin/talks`, `/admin/books/:id/pdf`, and `POST` endpoints return `401 Unauthorized`.

### Production Worker (`apps/api/worker.js` + `apps/api/admin.js`)
- **Local passwords disabled:** `admin.js` never accepts `LOCAL_ADMIN_PASSWORD` or `POST /admin/login`. Even if `LOCAL_ADMIN_PASSWORD` is present in Worker bindings, it is ignored and logged as a warning without printing the value.
- **Routing protection:** `wrangler.jsonc` configures `"run_worker_first": ["/api/*", "/admin", "/admin/*"]`, ensuring every admin UI and admin API request passes through `admin()` before static `ASSETS`.
- **Primary recommended mode — Cloudflare Access (`ADMIN_ACCESS_ISSUER`, `ADMIN_ACCESS_AUD`, `ADMIN_EMAILS`):**
  - Verifies `Cf-Access-Jwt-Assertion` RS256 signatures against `${ADMIN_ACCESS_ISSUER}/cdn-cgi/access/certs` (cached JWKS via `jose`).
  - Validates `issuer`, `audience`, `exp`, `sub`, and `email`, then requires normalized `email` membership in `ADMIN_EMAILS`.
  - Denies all unauthenticated requests (`403`) by default, preventing direct `workers.dev` or API bypass.
- **Fallback owner mode — Google Owner OAuth (`ADMIN_GOOGLE_EMAIL`, `FACEBOOK_AUTH_ORIGIN`):**
  - Active only when neither `ADMIN_ACCESS_ISSUER` nor `ADMIN_ACCESS_AUD` is configured.
  - Issues `__Host-dhamma-session` (`Secure; HttpOnly; SameSite=Lax; Path=/`) stored as SHA-256 hashes in D1 `account_sessions` with `admin_email` matched case-insensitively against `ADMIN_GOOGLE_EMAIL`.
  - Ordinary non-admin sessions (`admin_email = NULL`) and unauthenticated subroute/API requests (`/admin/books`, `/admin/books/:id/pdf`, `POST /admin/*`) are rejected with `403 Forbidden`.
- **Security headers & CSRF:**
  - All admin HTML pages send `Cache-Control: no-store`, strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: same-origin` (keeping same-origin `Origin` headers intact for `<form method="post">` CSRF checks while preventing cross-origin referrer leakage).
  - All mutating `POST` routes enforce `Origin === new URL(request.url).origin`.

## 3. Local Development Setup

1. Copy `.dev.vars.example` to `.dev.vars` at the repository root:
   ```sh
   cp .dev.vars.example .dev.vars
   ```
2. Edit `.dev.vars` and replace `LOCAL_ADMIN_PASSWORD` with a strong local password (never commit `.dev.vars`).
3. Start the dev server:
   ```sh
   pnpm dev:web
   ```
4. Open `http://127.0.0.1:5173/admin` or `http://localhost:5173/admin` and sign in.

## 4. Production Authentication Runbook (Cloudflare Access)

1. In Cloudflare Zero Trust, create a Self-Hosted Access application covering `/admin` and `/admin/*` on the production hostname (and disable or protect `workers.dev` direct access if a custom domain is active).
2. Configure an Allow policy restricted to authorized administrator emails (never enable bypass or unauthenticated access).
3. Configure Worker variables (`wrangler.jsonc` or Cloudflare dashboard with `keep_vars: true`):
   - `ADMIN_ACCESS_ISSUER`: `https://<your-team>.cloudflareaccess.com` (no trailing slash)
   - `ADMIN_ACCESS_AUD`: Application Audience (AUD) tag from the Access application
   - `ADMIN_EMAILS`: Comma-separated list of authorized administrator email addresses
4. Ensure `LOCAL_ADMIN_PASSWORD` is **never** added as a production Worker secret or variable.
5. Deploy (`wrangler deploy`) only after owner approval, then verify:
   - Unauthenticated direct `POST /admin/books` and `GET /admin` without `Cf-Access-Jwt-Assertion` return `403`.
   - Allowlisted administrator succeeds via Access login and can sign out via `/cdn-cgi/access/logout`.
   - Non-allowlisted authenticated Access users receive `403`.
