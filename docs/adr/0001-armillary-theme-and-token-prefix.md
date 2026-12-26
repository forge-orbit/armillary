---
status: accepted
---

# Use the `armillary` theme slug and `--armillary-*` token prefix

Armillary extracts only Orrery's active Direction B theme and omits Orrery's legacy rollback theme so the standalone design system starts with a single canonical visual language. We renamed the theme slug from `direction-b` to `armillary` and the local token prefix from `--orrery-*` to `--armillary-*` so tokens remain product-neutral and reusable across Forge Orbit surfaces beyond Orrery.

## Semantic color roles

Early Armillary README prose suggested collapsing attention states into brand orange. Orrery's active Direction B theme deliberately separates these roles: orange identifies the brand, ink emphasizes primary actions, teal signals agent activity, and amber signals attention. Extraction preserves Orrery's established role separation in both light and dark modes to avoid unintended regressions.

## Consequences

- Future Orrery migration will swap `--orrery-*` references and `data-astryx-theme="direction-b"` to `--armillary-*` and `data-astryx-theme="armillary"`.
- Generated theme files are always rebuilt through the Astryx CLI (`astryx theme build`), never edited by hand.
