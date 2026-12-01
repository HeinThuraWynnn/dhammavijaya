# Phase 2.1 Verification Evidence

**Date:** 2 December 2026 (Asia/Bangkok)

This document records only checks actually run in this workspace. No screenshot is marked as captured unless a real running application produced it.

## Automated checks

| Check | Result | Evidence |
|---|---|---|
| Shared regression tests | PASS — 12/12 | `node --test packages/shared/test/*.test.js` |
| Mobile TypeScript | PASS | `apps/mobile/node_modules/.bin/tsc -p apps/mobile/tsconfig.json --noEmit` |
| Mobile ESLint | PASS | `apps/mobile/node_modules/.bin/eslint .` |
| Web production build | PASS | `apps/web/node_modules/.bin/vite build` |
| API admin integration | BLOCKED | Existing sandbox loopback `EPERM 127.0.0.1` limitation; not treated as an application failure |

## Acceptance matrix

| Surface / flow | Status | Notes |
|---|---|---|
| Web desktop account entry | NOT TESTED | Build verified; live browser screenshot unavailable |
| Web mobile viewport account entry | NOT TESTED | Responsive CSS added; live viewport not captured |
| Installed PWA | BLOCKED | No installed PWA runtime available |
| Android Emulator | BLOCKED | `adb` unavailable in PATH; no runtime screenshot evidence |
| iOS Simulator | BLOCKED | `simctl` cannot connect to CoreSimulatorService (`Connection refused`) |
| Splash and dedication | NOT TESTED | Source/build only |
| Settings and localization | NOT TESTED | Source/build only |
| Today / sitting / walking setup | NOT TESTED | Shared timer tests pass; UI runtime not captured |
| Active meditation / stop dialog / completion | PARTIAL | Shared lifecycle tests pass; device timing/audio not verified |
| Journal empty/populated states | PARTIAL | Journal logic is covered; rendered states not screenshot-verified |
| Merit boundary and duplicate prevention | PASS | Shared tests cover under-10, exact-10, early termination, and duplicate completion behavior |

## Tooling blockers

- Chrome DevToolsActivePort is absent at `~/Library/Application Support/Google/Chrome/DevToolsActivePort`; repeated browser-review attempts would not provide evidence.
- No `adb` executable was available.
- CoreSimulatorService was unavailable, so `simctl` could not enumerate or capture a simulator.

## Reproduction when tooling is available

1. Start the web app and capture the account entry at desktop and 360/390/430px widths in Burmese and English.
2. Launch the Expo development build on an Android emulator and capture the same screens plus the meditation lifecycle.
3. Boot an iOS Simulator, launch the app, and capture the same matrix.
4. Record each screenshot path in this matrix and change only evidence-backed statuses to PASS.
