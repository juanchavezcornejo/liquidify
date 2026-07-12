/**
 * Design tokens for \@liquidify/react — the Style Dictionary single source
 * of truth. Every spatial, typographic, color, and motion value in the
 * library is emitted from this package as a CSS custom property
 * (`--lq-*`) and a TypeScript constant.
 *
 * ## Unit policy (ADR-0003)
 *
 * `rem`-primary. Spacing, sizing, typography, and radius tokens are
 * emitted as `rem` so they honor browser zoom and Dynamic Type. Source
 * values are declared as HIG `pt` and transformed to `rem` at build
 * time (`13pt → 0.8125rem` at the 16px root). Raw `px`, `em`, and `pt`
 * are forbidden in consumer-package `src/` — `no_raw_css_units.py`
 * enforces this at pre-commit.
 *
 * ## Categories (v0.1)
 *
 * `space`, `radius`, `font-size`, `line-height`, `letter-spacing`,
 * `font-weight`, `color`, `shadow`, `duration`, `easing`, `z`, `bp`,
 * `hit-target`. Adding a needed value resolves by adding a token, not
 * by inlining at the call site.
 *
 * ## iOS baseline (ADR-0014)
 *
 * A single iOS baseline — no platform-variant switching. `build/web/ios/`
 * holds `variables.css` and `tokens.json`; `build/tokens.ts` carries a
 * canonical TypeScript type mirror. The default public artifacts
 * (`build/web/variables.css`, `build/web/tokens.json`, and this package's
 * `./variables.css` / `./tokens.json` exports) are byte-identical copies
 * of the iOS build. macOS/iPadOS raw sources remain archived on disk under
 * `src/raw/{macos,ipados}/` — unread by the build, retained only as a
 * re-open path if a platform variant is ever revived. Run
 * `pnpm --filter @liquidify/tokens build` to regenerate.
 *
 * ## Build pipeline
 *
 * 1. Author HIG-pt source values in `src/raw/ios/`.
 * 2. The pt/rem transform (Style Dictionary) converts every pt
 *    value to rem at src/transforms/pt-to-rem.ts (LQ-302).
 * 3. Style Dictionary emits CSS custom properties, a typed TS
 *    declaration, and a JSON manifest for the iOS baseline.
 *
 * @see ADR-0003 — CSS units and token policy
 * @see ADR-0014 — iOS-only engine; platform-variant switching removed
 * @see LQ-301 · Style Dictionary config (13 categories)
 * @see LQ-302 · HIG-pt → rem transform
 * @see LQ-303 · Token output targets (CSS/TS/JSON)
 */

/*
 * The LQ-526 preset (see ./tailwind-preset) is intentionally NOT re-exported
 * from this barrel: no_raw_css_units.py (ADR-0003) bans any framework
 * utility-preset reference in packages/*\/src/** runtime code, since it is an
 * optional consumer integration, not a runtime dependency of this package.
 * Import it via the dedicated subpath instead: @liquidify/tokens/tailwind-preset.
 */
export { PT_REM_RATIO, ptToRem, ptToRemFilter } from "./transforms/pt-to-rem"
