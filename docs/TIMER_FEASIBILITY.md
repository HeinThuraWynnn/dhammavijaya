# PWA timer feasibility

**Recommendation for the birthday release.** Use a foreground countdown with a completion bell after a user gesture where audio is available, and provide visual completion feedback. Recover the session on return after suspension. Keep locked-screen bell delivery outside the release promise until verified on supported physical devices.

## Evidence collected

| Evidence | Result | Limit |
|---|---|---|
| Node model experiment, 1 December 2026 | A serialized deadline yielded 60 seconds at start, 15 seconds on return after 45 seconds, and zero at and after expiry. Repeated reconciliation wrote one completion to a map keyed by session ID. | Demonstrates the arithmetic and stable-key model with a simulated clock. Browser persistence, concurrent writes, interruption and sound remain untested. |
| Browser lifecycle documentation | Hidden pages can be throttled, frozen or discarded. This supports calculating against a saved deadline at startup and foregrounding. | It cannot establish when a callback or bell will run on a specific phone. [Chrome Page Lifecycle](https://developer.chrome.com/docs/web-platform/page-lifecycle-api) |
| WebKit issue history | WebKit recorded cases where iOS suspended audio when focus changed. | Historical observations carry no implication for a particular current device and OS build. [WebKit issue 261554](https://bugs.webkit.org/show_bug.cgi?id=261554) |
| Physical iOS discovery | Local Apple device discovery timed out initializing CoreDevice. | No test runs were recorded and no supported device audio behavior has been verified. |

The arithmetic check used a start of 100000 ms and a deadline of 160000 ms, with injected times 100000, 145000, 160000 and 190000 ms. The formula was `max(0, deadline - now)`. The expected terminal entry was the original session ID and its deadline, even after the later reconciliation.

## Proposed device spike

Use a disposable HTTPS harness with a 60-second timer, a test sound activated from Start, IndexedDB, and logs of scheduled deadline, observed callback, page visibility and audio outcome. Test Safari and installed mode on iPhone, Chrome and installed mode on Android, and a desktop baseline. Record device, OS, browser build and mode, power settings, audio route, and three trials per scenario. Use a separate stopwatch and capture audible cue timing.

| Scenario | Proposed criterion |
|---|---|
| Foreground, online and offline after setup | Visual completion and, when audio is enabled, bell within one second of deadline. Save one record. |
| Switch app or lock, return before expiry | Remaining time within one second of the external clock on return. |
| Switch app or lock past expiry | Restore completed state within one second of return, with one saved record across repeated returns. Record background audio separately. |
| Reload, force-close, or open two tabs near expiry | Restore from durable state when data persists. Verify atomic completion by stable ID and a single saved record. |
| Muted audio, route change, low power mode or interrupted audio | Record observed audio and verify visible status on return. |
| Change wall clock, clear browser data, or deny storage | Evaluate time-jump handling, recovery and backup UX. A failed durable write should surface before the timer reports that a recoverable session has started. |

Use the observed device matrix to decide if optional screen wake lock is useful. Keep the visual completion state after resume and avoid a surprise replay of a missed foreground bell. Any requirement for an on-time locked-screen bell triggers a separate platform decision.
