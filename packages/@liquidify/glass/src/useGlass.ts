"use client"

import type { CSSProperties } from "react"
import { useEffect, useMemo } from "react"
import { type BackdropType, useBackdropContext } from "./Backdrop"
import { ensureFilterHost } from "./filter-host"
import { type ContrastLevel, useIncreaseContrastContext } from "./IncreaseContrast"
import { glassLayers } from "./layers"
import type { GlassMaterial, GlassPerf } from "./layers/l1-svg-filter"
import { useMaterialContext } from "./Material"
import type { GlassShape } from "./shape"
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
   * Material of the surface — `frosted · regular · clear` (§06, D6).
   * Drives the `data-glass-material` attribute the cascade reads in
   * `glass.css` (filter id) and the generated material tokens (blur + fill).
   * Override chain: this prop, else the enclosing `<Material default>`, else
   * `"regular"`.
   */
  readonly material?: GlassMaterial
  /**
   * Perf budget of the surface. Drives `data-glass-perf` so the
   * `[data-glass-material][data-glass-perf]` selector picks the matching
   * filter id (ADR-0006/0007). When omitted, derives from the enclosing
   * `<Backdrop type>` — `high` volatility opts into the edge-lensing filter,
   * `static`/`low` stay on the cheap one. Override chain:
   * `prop ?? backdrop-derived ?? "low"`.
   */
  readonly perf?: GlassPerf
  /**
   * Silhouette of the surface — `rect · pill · circle · squircle` (§04).
   * Drives `data-glass-shape`, which routes the surface to the matching
   * shape-parametric lens filter (and, for `squircle`, the superellipse
   * `clip-path`). Defaults to `"rect"`; `GlassPrimitive` upgrades it
   * automatically from the measured corner radius, so fully-rounded surfaces
   * (switch thumbs, sliders) refract as pills/circles with no opt-in.
   */
  readonly shape?: GlassShape
  /**
   * App-forced high-contrast level (§06, LQ-532/534). Override chain:
   * `prop ?? <IncreaseContrast level> ?? "auto"`. When the resolved level is
   * `"on"`, the surface stamps `data-glass-contrast="on"`, which the `glass.css`
   * cascade reads to remap the colour tokens to their increased-contrast (-ic)
   * siblings and provide an opaque readability fill. Material selection,
   * blur and refraction settings remain unchanged (ADR-0019).
   */
  readonly contrast?: ContrastLevel
}

/** Props a surface element spreads to adopt the glass styling. */
export interface GlassSurfaceProps {
  /** The `lq-glass` class consumed by `glass.css`. */
  readonly className: string
  /**
   * Material (§06, ADR-0007). The cascade in `glass.css` and the generated
   * material tokens key the filter id and blur/fill off this attribute.
   */
  readonly "data-glass-material": GlassMaterial
  /**
   * Perf budget (ADR-0006/0007). Pairs with `data-glass-material` so the
   * `[data-glass-material][data-glass-perf]` selector resolves the matching
   * filter id.
   */
  readonly "data-glass-perf": GlassPerf
  /**
   * Declared backdrop volatility (§04) — `static · low · high`, from the
   * enclosing `<Backdrop>`. The render-mode machinery (idle / light-only /
   * live) keys off this attribute; CSS can also scope animation to it.
   */
  readonly "data-glass-backdrop": BackdropType
  /**
   * Surface silhouette (§04). The `[data-glass-shape][data-glass-perf]`
   * cascade routes the matching shape-parametric filter.
   */
  readonly "data-glass-shape": GlassShape
  /**
   * App-forced high contrast (LQ-532/534). Present only when an enclosing
   * `<IncreaseContrast level="on">` (or a `contrast="on"` prop) forces the
   * subtree; the `glass.css` `[data-glass-contrast="on"]` cascade then remaps
   * the colour tokens to their -ic siblings and provides an opaque fill.
   * Absent on the default (`auto`/`off`) path.
   */
  readonly "data-glass-contrast"?: "on"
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
}

/**
 * Style a glass surface. Returns the spreadable props that adopt the CSS/SVG
 * engine: the `lq-glass` class, the material/perf/backdrop data attributes
 * the `glass.css` cascade reads, and the layer-composed `--lq-glass-*`
 * custom properties.
 *
 * **Zero-config** (§06): outside any `<Material>` the hook auto-mounts the
 * shared SVG filter host on first client render, so a bare `<Button/>` with
 * no provider renders the full material. On the server nothing mounts and
 * the static floor renders; the host hydrates in with no mismatch because it
 * lives outside the consumer's tree.
 *
 * @see §04 — the engine model (CSS `backdrop-filter` + SVG filters)
 * @see §06 — providers and the `prop ?? context ?? default` chain
 * @see ADR-0004 — surface style is the composed `--lq-glass-*` custom properties
 * @see ADR-0009 — CSS/SVG only, no capture
 */
export function useGlass(options: UseGlassOptions = {}): UseGlassResult {
  const className = options.className
  const consumerStyle = options.style
  const materialContext = useMaterialContext()
  const backdropContext = useBackdropContext()
  const contrastContext = useIncreaseContrastContext()
  const contrast = options.contrast ?? contrastContext?.level ?? "auto"
  const forced = contrast === "on"
  const contrastScope = options.contrast ?? contrastContext?.level
  // Increased contrast retains material selection (ADR-0019): it never forces a material or
  // touches the engine. Material follows the normal prop ?? context ?? default
  // chain; `forced` only stamps data-glass-contrast so glass.css can remap the
  // colour tokens to their -ic siblings.
  const material = options.material ?? materialContext?.defaultMaterial ?? "regular"
  const backdrop = backdropContext?.type ?? "low"
  const perf = options.perf ?? (backdrop === "high" ? "high" : "low")
  const shape = options.shape ?? "rect"

  // Zero-config auto-mount: only the no-provider path schedules a host;
  // <Material> owns the mount (and its election) when present.
  const missingProvider = materialContext === null
  useEffect(() => {
    if (missingProvider) ensureFilterHost()
  }, [missingProvider])

  return useMemo<UseGlassResult>(() => {
    return {
      props: {
        className: className ? `lq-glass ${className}` : "lq-glass",
        "data-glass-material": material,
        "data-glass-perf": perf,
        "data-glass-backdrop": backdrop,
        "data-glass-shape": shape,
        style: consumerStyle ? { ...STANDARD_SURFACE_VARS, ...consumerStyle } : STANDARD_SURFACE_VARS,
        ...(forced ? { "data-glass-contrast": "on" as const } : {}),
        // An explicit off/auto scope must reset inherited app-forced colors.
        // Keep the private DOM hook absent outside a declared contrast scope.
        ...(contrastScope ? { "data-lq-contrast": contrastScope } : {}),
      },
    }
  }, [className, consumerStyle, material, perf, backdrop, shape, forced, contrastScope])
}
