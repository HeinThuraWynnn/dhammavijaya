# Dhamma Vijaya — Editorial Design System

## Direction

A digital monastery: still, readable, Burmese-first, and shaped by real practice and source material. Use warm paper, dark ink, teak brown, muted brass only as a decorative accent, and a restrained lotus green for practice actions. Preserve the original emblem and dedication portrait.

## Tokens and accessibility

Shared semantic color, spacing, type, radii, and touch target tokens live in `packages/shared/src/tokens.ts`; Web mirrors them in `apps/web/src/style.css`. Keep body text at accessible contrast. Gold is decorative only. Maintain visible focus, minimum 44px interactive targets, and reduced-motion support.

## Typography

Use the Myanmar-safe system stack (`Noto Sans Myanmar`, `Pyidaungsu`, `Myanmar Sangam MN`, system UI). Burmese must retain zero letter spacing and a line height of 2 (twice the font size on native). English display headings may use the existing serif stack. Do not truncate primary Myanmar labels.

## Composition rules

- Use typography, whitespace, and subtle separators before panels, pills, or shadows.
- A panel is justified by a distinct task boundary; do not wrap every screen in a card.
- Use solid fill for the primary action only. Use underline, weight, or a pale fill to show selected navigation and options.
- Present library and journal content as readable rows grouped by actual metadata and dates.
- Use actual imagery only when the catalog provides cleared assets. Otherwise use metadata-led typography.
- Keep active practice and reading surfaces quiet, with controls focused on the task.

## Current implementation

Today’s Web and Expo setup use the clock as the visual anchor, unboxed mode and duration selections, and one prominent practice action. Web book entries use an editorial metadata list. See `docs/PRODUCT_EXPERIENCE.md` and `docs/UI_UX_PROGRESS.md` for scope and evidence.

Use the brass outline for the practice dial. In catalogs, give the opening book a parchment field and a narrow teak rule. Subsequent books and listening collections use title-first rows and fine separators. Actual catalog numbers identify books.
