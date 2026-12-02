# Offline QA matrix

Updated 2 December 2026 (Asia/Bangkok). Status is **not run** unless evidence is linked. Simulator-only checks must not be reported as physical-device acceptance.

The signed Release installed on iPhone 11 and iPad mini 7. Both devices denied launch before any offline scenario could run. See the [device handoff](HANDOFF.md#physical-ios-install-and-offline-work--2-december-2026).

| Scenario | Android | iOS | Expected result |
|---|---|---|---|
| Fresh install, airplane-mode first launch | Not run | Not run | Dedication and guest entry load; practice and local DB initialize without a request; no bundled book is claimed until cleared content ships. |
| Previously signed-in user launches offline | Not run | Not run | Cached account-scoped records remain accessible; session is labeled unverified; no protected server resource is accessible. |
| Network loss during sitting/walking | Not run | Not run | Timer, completion cue, save, and navigation continue unaffected. |
| Background/terminate during timer | Not run | Not run | Deadline reconciliation creates exactly one terminal history record after resume/relaunch. |
| Offline journal and Merit activity | Not run | Not run | Records save in the current guest/account database namespace. |
| Offline catalog and search | Not run | Not run | Last cached books/talks appear; local book search works; no cache yields a calm empty/unavailable state. |
| Cleared book download | Not run | Not run | Progress is visible, cancel removes temporary file, retry works, checksum/size verified, completed file survives restart. |
| Interrupted/corrupt/low-storage download | Not run | Not run | No partial file is offered as readable; retry and storage error are recoverable. |
| Offline PDF after restart | Not run | Not run | Local PDF opens; worker scripts/fonts/CMaps are local; page and bookmark restore. |
| Network loss while reading remote PDF | Not run | Not run | Page context remains; a cached/downloaded copy is unaffected. |
| Wi-Fi to mobile data / airplane mode | Not run | Not run | Connectivity transitions update status without request storms or practice interruption. |
| Connected Wi-Fi without Internet | Not run | Not run | Status becomes offline/degraded after bounded reachability check. |
| API unavailable, Internet available | Not run | Not run | Status distinguishes server unavailability; unrelated local functions remain usable. |
| Recovery after network return | Not run | Not run | Catalog refreshes without duplicate visible entries or repeated prompts. |
| Account switch | Not run | Not run | Guest and each account’s practice/Merit remain isolated. |
| YouTube unavailable, retry | Not run | Not run | Selected talk/context remains; user can retry; no video download is offered. |
| Expo OTA check offline | Not run | Not run | Embedded app opens; update failure does not block startup. |
| Upgrade from beta | Not run | Not run | Existing SQLite user data and SecureStore session survive; schema is additive. |

## Verification record

No scenarios above were executed in this implementation turn. The local package operation exposed a pnpm lockfile/store mismatch and the sandbox had network access disabled. Prior dated evidence is recorded separately in `HANDOFF.md` and `NATIVE_UI_PARITY.md`; it does not satisfy this matrix.
