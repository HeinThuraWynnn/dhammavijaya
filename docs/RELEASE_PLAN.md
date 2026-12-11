# Birthday release plan

Target date and commemorative timezone are open. The proposed public release combines private offline practice tools with a small teacher-reviewed introductory path and a curated Dhamma collection.

| Gate | Evidence needed |
|---|---|
| Phase 00 decision | Confirm birthday date and timezone, scope, decision owners, reviewer, and expected cost ceiling. Agree on foreground-first timer behavior using the device results. |
| Phase 01 foundation | Installable bilingual shell, CI, isolated Cloudflare environments and supported browser matrix. |
| Phase 02 private practice | Sitting and walking timers, restart recovery, duplicate prevention, offline journal, backup validation and restore. |
| Phase 03 content | Curated collection and findability checks. Review publication and takedown workflows. Verify the implemented catalog admin with an authorized editor and check an unpublish on the public API. |
| Phase 04 path | Named teacher approval, source and translation checks, rights evidence and signed-off introductory lessons. |
| Phase 05 launch | Verify accessibility, privacy boundaries, physical-device timer behavior, cache withdrawal, production capacity, branding permission or approved text-only identity, and a dated launch checklist. |

When the date is known, work backward from the launch gate and reserve time for device retests and teacher revisions. If approvals cannot be secured in time, seek a decision on holding the public release or commemorating with a separately labeled practice-tools preview. Missing rights or teacher review keeps the affected material unpublished.

## Internal Android beta checkpoint — 2 December 2026

The Expo Android beta APK is built and install-checked on an emulator. It includes the corrected native splash logo, Android system-bar safe areas, clearer sitting/walking mode selection and an Expo Updates client configured for the `beta` channel. This is an internal preview milestone, not a public release gate or evidence of production OTA delivery. No OTA bundle has been published; publishing and network/device verification remain open. See the [Android beta handoff](ANDROID_BETA.md) for the artifact hash, exact verification scope and build caveat.

## Versioned mobile delivery checkpoint — 11 December 2026

The mobile app now tracks native and user-facing versions in Git, uses Expo Update channels for beta and production, and has a platform-aware minimum-version screen backed by a Worker policy endpoint. Version `1.0.1` uses Android code `3` and iOS build `3`. The internal Android APK and its hash are recorded in the [Android beta handoff](ANDROID_BETA.md). Worker configuration passed a Wrangler dry-run. Cloudflare deployment and OTA publication remain open because the workspace has no authenticated Wrangler session and no update bundle has been published. The blank download URLs keep the force gate disabled by default. See the [mobile release guide](MOBILE_RELEASES.md).


## Preview checkpoint on 2 December 2026

The worktree includes the web/PWA, Android WebView demo and Expo app, plus native book/talk sub-navigation and a PDF.js mobile reader. The Content Studio supports local password sessions and Worker Access/owner-Google admin modes. Recorded checks at separate checkpoints include 12/12 shared tests and UI build/type/lint/export checks, and later admin checks including 13/13 shared/signup tests, 2/2 admin tests, Chrome UI evidence and Wrangler dry-run. See the [handoff](HANDOFF.md) and [admin progress](admin/ADMIN_PROGRESS.md) for scope and evidence; these results were not rerun for this update.

The project remains a preview, not cleared for public launch. Remaining gates include named teacher/editor and publisher review, rights/embedding/branding evidence, birthday date and timezone, agreed release scope and owners, deployed Worker/D1/provider verification, and the cross-platform visual/device matrix. The empty teaching catalog, Android talk playback and iOS Merit/PDF checks are specifically still open. A [Phase 2.1 matrix](PHASE_2_1_VERIFICATION.md) contains earlier blocked results; apply later evidence by surface without assuming that one QA pass closes every platform flow.
