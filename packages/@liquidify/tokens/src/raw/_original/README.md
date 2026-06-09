# `_original/` — pristine pre-tuning token snapshot (reference only)

These are the **original** Apple-platform glass tokens as they existed **before**
the `__screenshots__/`-driven fidelity tuning. They are kept purely for reference /
diffing; **nothing consumes them**.

## Provenance
- `color.json`, `material.json`, `shadow.json` — captured from commit **`33fa435`**
  (the pristine pre-tuning state; still the old **7-tier** material model:
  `ultrathin / thin / regular / thick / chrome / medium / ultrathick`, `100px` blur).
- `glass-engine.json` — did **not** exist at `33fa435`; captured from its
  introduction commit **`9cafb6e`** (`feat(glass): glass engine + material pipeline
  · LQ-426`). This is the earliest/original glass-engine (note: had no `saturate`
  key — that was added during later tuning).

## Why this is safe to keep here
- **Not built**: `style-dictionary.config.ts` builds an explicit platform list
  (`makePlatformConfig` over `ios|ipados|macos`); `_original/` is a sibling dir, so
  the `src/raw/${platform}/**` source globs never match it.
- **Not codegen'd**: `material-tokens.mjs` / `glass-engine.mjs` read only the
  canonical `raw/<platform>/<file>.json` paths.
- **Checker-exempt**: `no_raw_css_units` exempts `src/raw/**`, so the pristine raw
  `px`/`rgba()` literals here don't trip ADR-0003.

## The live (tuned) tokens
The current, in-use tokens live in `raw/{ios,ipados,macos}/` and follow the new
**3-material** model (`regular / interactive / clear`, each ± tint). Do not edit
`_original/` to change behavior — it is a frozen historical record.
