# Dhamma Vijaya — Native UI parity

Updated 2 December 2026 (`Asia/Bangkok`). The Web/PWA remains the visual baseline; native changes preserve existing practice, Merit, account, catalog, and persistence logic.

## Findings and fixes

| Area | Finding | Fix/status |
|---|---|---|
| Merit emblem | Native rendered the six transparent PNG layers at the same position. Inactive tinting became a solid mask and hid neighboring petals. | Compose every petal around the shared center with the web order/rotations (0°, 60°, 120°, 180°, 240°), render inactive layers as reduced-opacity original colors, and overlay active layers. Responsive container remains square and centered. |
| Merit controls | Seed status labels wrapped as an uneven four-plus-two layout. | Constrain seed controls to a balanced three-column layout with full touch-target height and Burmese-safe leading. |
| Burmese typography | Several native styles used compact fixed leading. | Shared native typography now uses generous Burmese-safe line heights; web and native Burmese text use a line height of twice the font size. |
| Dhamma | Books and talks previously shared one flat list. | Mobile now has `ဓမ္မစာပေ` and `ဓမ္မတရားတော်များ` sub-tabs, Myanmar/English bookshelf tabs, and an in-app PDF.js viewer with page and zoom controls. |

## Visual evidence

- Android emulator `emulator-5554`: guest entry and Merit screen verified at 1080×2400.
- A 4/6 Merit state was used to inspect petal alignment, center circle, labels, and inactive treatment.
- Dhamma sub-tabs and bookshelf were opened on Android. The first Google viewer failed on a 76 MB file (`This file is too large to preview`); it was replaced with an in-app PDF.js canvas viewer. The API endpoint returns `206 application/pdf` and exposes range headers.
- iPhone 17 simulator previously verified Dhamma talk playback; Merit parity still needs a separate iOS screenshot pass.

## Verification

- `pnpm --filter @repo/mobile typecheck` — passed.
- `node --test packages/shared/test/*.test.js` — 12 passed.
- Web build previously passed after the shared typography changes.

## Remaining gaps

- Run the 0/6, 1/6, 2/6, 3/6, 4/6, 5/6, and 6/6 Merit visual matrix on both Android and iOS. Business seed rules were not changed.
- Capture matching Web/native screenshots at 320×568, 360×800, 390×844, 430×932, and 768×1024.
- Confirm PDF.js rendering and range requests on iOS; Android needs a fresh reload after the final CORS-origin change.
- Native account/privacy/settings screens still need a screen-by-screen comparison against the Web reference.
