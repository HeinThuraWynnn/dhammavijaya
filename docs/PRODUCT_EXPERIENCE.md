# Dhamma Vijaya — Product Experience Direction

## Design thesis

Dhamma Vijaya is a quiet place to practise and read. Its interface borrows the pace and hierarchy of a well-kept Dhamma book: warm paper, dark readable ink, restrained teak accents, clear Myanmar typography, and generous pauses between decisions. The emblem and Sayadaw U Pandita dedication portrait remain original and unchanged.

## Product decisions

- **Today begins with practice.** Sitting and walking are the first decision, duration is a quick choice, and the large unboxed time display leads to one clear practice action. The optional bell is under practice options. Sitting and walking use the same ten-minute merit rule.
- **Navigation is quiet.** The small brand mark remains in the shell. Mobile uses a light bottom bar; wider Web navigation uses text and a thin active underline instead of outlined tab buttons.
- **Books are metadata first.** Catalog entries appear as an editorial list with actual title, available attribution, and PDF format. Numbering is positional and does not imply a cover or edition. Web readers open published catalog PDFs uploaded by an administrator.
- **Merit retains its six-seed emblem and existing business rules.** This pass does not change Merit calculations, carry-over, or activity logging.
- **Existing content and service behavior remain authoritative.** No covers, talk metadata, reading history, or spiritual achievements are invented.

## Accessibility and language

Keep the system Myanmar-safe font stacks, generous line height, visible keyboard focus, 44px minimum touch targets, and strong ink contrast. Myanmar letter spacing remains zero. Review Burmese terminology with a fluent human editor before publication; this implementation preserves existing copy rather than changing doctrinal terms.

## Scope and limitations

The web library separates books, listening and teaching search. Native books use full-width rows and title search. See UI_UX_PROGRESS.md for capture coverage.

## Public entry points

- The Worker root (`/`) is the public product landing page.
- The browser preview lives at `/preview/`; its static bundle is built with `WEB_BASE_PATH=/preview/` so JS, styles, images and the service worker resolve within that path.
- API and Content Studio routes remain on the Worker origin. OAuth callbacks keep using the existing root `/api/v1/auth/...` endpoints.
- Privacy, data deletion and About information pages remain available from the landing footer.
- The public Web preview reads published/admin-uploaded catalog PDFs only; opening a local PDF from the device is disabled for users.
- The Android WebView demo continues to support on-device PDF selection; this user-facing restriction applies to the Web preview only.
