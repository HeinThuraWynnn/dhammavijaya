# Architecture decisions

| Decision | Status | Rationale and consequence |
|---|---|---|
| React frontend with Cloudflare Workers, D1, R2 and Wrangler | Confirmed direction | Workers serve the public API, D1 stores public content and editorial metadata, and R2 holds authorized assets. The recorded preview deployment has D1 and R2 bindings. Release environment isolation remains open. |
| Installable PWA with IndexedDB | Preview implemented | IndexedDB stores active practice, history and Merit activity. The service worker caches the application shell and PDF.js support assets. Notes and backups are planned. Browser data can be cleared or evicted. [Storage behavior](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) |
| Deadline-based countdown | Preview implemented | Persist the session ID, kind, start and deadline in IndexedDB. Reconcile on launch and foregrounding and save one terminal result in a read-write transaction. The foreground browser callback triggers the optional cue. |
| Versioned publication and caching | Proposed | Use immutable content versions and a manifest of current versions and withdrawals. Reconcile removals on reconnect. Keep private data, rights evidence and draft content out of the service-worker public cache. |
| Separate admin trust boundary | Implemented in Worker source | The catalog admin accepts a verified Google owner session on the configured origin or an Access JWT with an allowlisted email when Access is configured. Local admin uses a separate password and SQLite. |
| Myanmar search | Proposed | Preserve display text, normalize indexed text and queries to NFC, and check Myanmar token boundaries and legacy encoding behavior against a reviewer-supplied corpus. Start with a small collection and evaluate recall before selecting a D1 search implementation. |

Use domain rules for timer and publication state independent of UI and storage adapters. Revisit the proposed TypeScript, Vite, React Router, Tailwind, Hono, Zod, TanStack Query, Zustand, Dexie, Workbox, Vitest and Playwright choices in Phase 01. Apply TDD to deadline reconciliation, storage migrations and publication decisions.

## Current runtime boundaries

- Web builds use Vite and React. The service worker precaches the hashed shell and support assets. The API and remote media are fetched online. PDF page positions are stored in localStorage. IndexedDB holds private practice and Merit records per origin.
- Vite development and preview mount a local SQLite-backed API. The Worker exposes `/api/v1/books`, `/api/v1/books/:id/pdf` and `/api/v1/youtube` and delegates other paths to static assets. D1 stores metadata and R2 serves published PDF objects with byte-range support. SQLite serves preview and published rows locally. The Worker serves published rows. It routes account requests under `/api/v1/auth/` and catalog management under `/admin`.
- The Android WebView loads a bundled shell on the app-assets origin and uses a configured Worker origin for online catalogs. Native code handles local file selection and lotus image export. Device and deployment verification is tracked in the [handoff](HANDOFF.md).
- Expo uses the shared practice and lotus rules, SQLite for device records and SecureStore for its bearer token. Its native OAuth flow exchanges a one-time code after the system browser returns to the app. Web uses a secure HTTP-only session cookie. D1 holds identity and session data. Web practice storage is per origin, Expo practice storage is per guest or account, and neither client syncs practice history to D1.
- Teaching search filters the bundled publication catalog. A versioned teaching API and withdrawal manifest remain proposed.

Model usage before committing to launch capacity. Multiply expected active days and API reads per visitor, estimate D1 rows scanned per query, and calculate R2 request counts and storage from the cleared media inventory. Compare peak and monthly demand against the chosen plan, including a cache-miss scenario. Traffic, asset volumes and billing ownership are pending.

Provider references · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
