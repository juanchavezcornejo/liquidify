import type { CSSProperties } from "react"
import { useMemo } from "react"
import { useGlassContext } from "./GlassRoot"
import { glassLayers } from "./layers"
import type { GlassMaterial, GlassPerf } from "./layers/l1-svg-filter"
import type { LayerStyle } from "./types"

/**
 * The surface contribution: every layer's `--lq-glass-*` custom properties
 * merged in composite order (L1 deepest → L3). Computed once from the layer
 * registry so the builders remain the single source of truth — the matching
 * declarations in `glass.css` are fallbacks, not a second copy of the values
 * (ADR-0004). Layers whose contribution is a `url(...)` reference (L1's
 * filter) are excluded: that stays a `glass.css` concern, and inlining a
 * non-`var()` value would fall outside the ADR-0003 style carve-out.
 */
const STANDARD_SURFACE_VARS: LayerStyle = Object.assign(
  {},
  ...glassLayers
    .map((layer) => layer.vars())
    .filter((vars) => {
      const values = Object.values(vars)
      return values.length > 0 && !values.some((value) => value.startsWith("url("))
    }),
)

// Frozen so the shared reference can be returned to many surfaces without a
// consumer being able to mutate every other surface's style by aliasing it
// (LQ review #8). Consumers needing an override get a fresh merged copy below.
Object.freeze(STANDARD_SURFACE_VARS)

/** Options accepted by {@link useGlass}. */
export interface UseGlassOptions {
  /**
   * Consumer class merged after the base `lq-glass` class. This is the
   * supported per-surface customisation seam: a component points its own
   * class here and overrides any `--lq-glass-*` custom property from that
   * class's CSS — the token cascade `glass.css` reads (ADR-0004). No raw
   * inline style is involved, so the override path stays ADR-0003 clean.
   */
  readonly className?: string
  /**
   * Consumer inline style, merged *after* the layer-composed `--lq-glass-*`
   * properties so a surface can override a single custom property without a
   * dedicated class. The engine itself only ever sets `--lq-glass-*: var(…)`
   * pairs (the ADR-0003 carve-out); any raw declarations here are the
   * consumer's own and are forwarded untouched.
   *
   * Stabilise the object identity if you pass overrides (e.g. `useMemo`):
   * `useGlass` keys its result memo on `style` by reference, so a fresh
   * literal each render produces a fresh result object. The output is
   * value-equal, so it is a perf rather than a correctness concern.
   */
  readonly style?: CSSProperties
  /**
   * Material tier of the surface. Drives the `data-glass-material` attribute
   * the cascade reads in `glass.css` (filter id) and `material-tokens`
   * (per-material blur). Stamped on *every* surface, not just
   * `GlassPrimitive` — this is the ADR-0007 surface contract. Default
   * `"regular"`.
   */
  readonly material?: GlassMaterial
  /**
   * Perf budget of the surface. Drives `data-glass-perf` so the
   * `[data-glass-material][data-glass-perf]` selector picks the matching
   * filter id (ADR-0006/0007). When omitted, falls back to the enclosing
   * `GlassRoot` subtree budget (LQ-425), then `"low"` — so a direct
   * `useGlass` consumer inherits the same perf as a `GlassPrimitive` sibling.
   * Override order: an explicit `perf` prop wins, else the `GlassRoot`
   * budget, else `"low"`.
   */
  readonly perf?: GlassPerf
}

/** Props a surface element spreads to adopt the glass styling. */
export interface GlassSurfaceProps {
  /** The `lq-glass` class consumed by `glass.css`. */
  readonly className: string
  /**
   * Material tier (ADR-0007). The cascade in `glass.css` and
   * `material-tokens.generated.css` keys the filter id and per-material blur
   * off this attribute.
   */
  readonly "data-glass-material": GlassMaterial
  /**
   * Perf budget (ADR-0006/0007). Pairs with `data-glass-material` so the
   * `[data-glass-material][data-glass-perf]` selector resolves the matching
   * filter id.
   */
  readonly "data-glass-perf": GlassPerf
  /**
   * The composed `--lq-glass-*` custom properties (ADR-0004), with any
   * consumer `style` merged on top. Spread onto the element — never written
   * as a literal `style={…}` in package source, so the ADR-0003 checker's
   * single carve-out is honoured by construction.
   */
  readonly style: CSSProperties
}

/** Result of {@link useGlass}. */
export interface UseGlassResult {
  /** Spreadable props for the glass surface element. */
  readonly props: GlassSurfaceProps
  /**
   * `true` in dev when the surface is rendered outside a `GlassRoot`. Callers
   * use this to stamp a diagnostic attribute without calling `useGlassContext`
   * a second time — eliminating the double context read per render.
   */
  readonly missingRoot: boolean
}

/**
 * Style a glass surface. Returns the spreadable props that adopt the CSS/SVG
 * engine: the `lq-glass` class, the material/perf data attributes the
 * `glass.css` cascade reads, and the layer-composed `--lq-glass-*` custom
 * properties. The engine is CSS/SVG only (ADR-0011): there is no tier, no
 * capability probe, and no per-surface GPU work.
 *
 * @see §24 — the v2 engine model (CSS `backdrop-filter` + SVG filters)
 * @see ADR-0004 — surface style is the composed `--lq-glass-*` custom properties
 * @see ADR-0011 — CSS/SVG only, no capture
 */
export function useGlass(options: UseGlassOptions = {}): UseGlassResult {
  const className = options.className
  const consumerStyle = options.style
  const material = options.material ?? "regular"
  // Perf override chain `prop > GlassRoot perf > "low"` (ADR-0006/0007). Read
  // here — the sole stamping authority — so a direct consumer (Button) inherits
  // the subtree budget identically to a delegating `GlassPrimitive`.
  const glassContext = useGlassContext()
  const perf = options.perf ?? glassContext?.perf ?? "low"
  // Computed outside useMemo so GlassPrimitive can read it without calling
  // useGlassContext a second time — one context read per render cycle.
  // Missing-root is surfaced via the inspectable MISSING_ROOT_ATTR marker
  // (GlassPrimitive), not a console log — the repo bans console.* in shipped
  // source.
  const missingRoot = process.env.NODE_ENV !== "production" && glassContext === null
  return useMemo<UseGlassResult>(() => {
    return {
      missingRoot,
      props: {
        className: className ? `lq-glass ${className}` : "lq-glass",
        "data-glass-material": material,
        "data-glass-perf": perf,
        style: consumerStyle ? { ...STANDARD_SURFACE_VARS, ...consumerStyle } : STANDARD_SURFACE_VARS,
      },
    }
  }, [className, consumerStyle, material, perf, missingRoot])
}
