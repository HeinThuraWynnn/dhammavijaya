# Architecture decisions

| Decision | Status | Rationale and consequence |
|---|---|---|
| React frontend with Cloudflare Workers, D1, R2 and Wrangler | Confirmed direction | Workers serve the public API, D1 stores public content and editorial metadata, and R2 holds authorized assets. Provision environments during foundation work. |
| Installable PWA with IndexedDB | Proposed | Keep sessions, notes, preferences and backups independent of API uptime. A service worker caches the shell and cleared content after setup. Inform users that browser data can be cleared or evicted. [Storage behavior](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) |
| Deadline-based countdown | Proposed | Persist a session ID, kind, start, and end timestamp before reporting a successful start. Recompute on launch and foregrounding. Save one terminal result transactionally by ID. Browser callbacks refresh the display and trigger the foreground cue. |
| Versioned publication and caching | Proposed | Use immutable content versions and a manifest of current versions and withdrawals. Reconcile removals on reconnect. Keep private data, rights evidence and draft content out of the service-worker public cache. |
| Separate admin trust boundary | Proposed | Protect the eventual admin portal with Cloudflare Access and validate JWT signature, issuer, audience and expiry in the Worker before checking application roles. Prior to the admin portal, use reviewed, version-controlled content releases. |
| Myanmar search | Proposed | Preserve display text, normalize indexed text and queries to NFC, and check Myanmar token boundaries and legacy encoding behavior against a reviewer-supplied corpus. Start with a small collection and evaluate recall before selecting a D1 search implementation. |

Use domain rules for timer and publication state independent of UI and storage adapters. Revisit the proposed TypeScript, Vite, React Router, Tailwind, Hono, Zod, TanStack Query, Zustand, Dexie, Workbox, Vitest and Playwright choices in Phase 01. Apply TDD to deadline reconciliation, storage migrations and publication decisions.

Initial API candidates are versioned reads for teachings and teaching detail, categories, teachers, search, practice paths and a content manifest. Define contracts when the relevant slice enters development. Defer endpoints for daily quotes and programs with those features.

Model usage before committing to launch capacity. Multiply expected active days and API reads per visitor, estimate D1 rows scanned per query, and calculate R2 request counts and storage from the cleared media inventory. Compare peak and monthly demand against the chosen plan, including a cache-miss scenario. Traffic, asset volumes and billing ownership are pending.

Provider references · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
