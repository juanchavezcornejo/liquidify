import type { CSSProperties } from "react"
import { useMemo } from "react"
import { useGlassContext } from "./GlassRoot"
import { glassLayers } from "./layers"
import type { GlassMaterial, GlassPerf } from "./layers/l1-svg-filter"
import { negotiateTier } from "./tier-negotiation"
import type { GlassCapabilities, GlassTier, LayerStyle } from "./types"

/**
 * Default state of the cinematic feature flag. The opt-in L4 WebGL tier stays
 * off at v0.1 (ADR-0004) until the shader pipeline ships.
 */
export const CINEMATIC_FLAG_DEFAULT = false

/**
 * The standard-tier surface contribution: every layer's `--lq-glass-*` custom
 * properties merged in composite order (L1 deepest → L3). Computed once from
 * the layer registry so the builders remain the single source of truth — the
 * matching declarations in `glass.css` are fallbacks, not a second copy of the
 * values (ADR-0004). Layers whose contribution is a `url(...)` reference (L1's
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
  /** Consumer opt-in to the cinematic (L4) tier. Defaults to off. */
  readonly cinematic?: boolean
  /** Override detected capabilities — primarily for SSR and tests. */
  readonly capabilities?: GlassCapabilities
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
   * (per-platform blur). Stamped on *every* surface, not just
   * `GlassPrimitive` — this is the ADR-0007 surface contract that lifts
   * iOS blur (dim 5) and perf-filter selection (dim 6). Default `"regular"`.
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

/** Props a surface element spreads to adopt the negotiated glass styling. */
export interface GlassSurfaceProps {
  /** The `lq-glass` class consumed by `glass.css`. */
  readonly className: string
  /** The negotiated tier, surfaced for the deferred L4 pass. */
  readonly "data-tier": GlassTier
  /**
   * Material tier (ADR-0007). The cascade in `glass.css` and
   * `material-tokens.generated.css` keys the filter id and per-platform blur
   * off this attribute; without it iOS blur silently falls back to the macOS
   * `:root` value.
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
  /** The negotiated rendering tier. */
  readonly tier: GlassTier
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
 * Client-side cache for the WebGL probe. The answer cannot change within a
 * document's lifetime, so a tree of cinematic surfaces probes at most once
 * instead of once per surface — every probe otherwise allocates a real GL
 * context, and browsers cap those at ~16 before forcing context loss
 * (LQ review #6).
 *
 * Cache is keyed by `document` identity, not module identity: HMR, multi-
 * window setups, or a test swapping `globalThis.document` get a fresh probe
 * automatically instead of inheriting a stale answer from a prior document.
 * Reset by tests via {@link resetCapabilitiesCache}.
 */
let cachedCapabilities: GlassCapabilities | undefined
let cachedDocument: Document | undefined

/** Test-only: clear the {@link detectCapabilities} cache between cases. */
export function resetCapabilitiesCache(): void {
  cachedCapabilities = undefined
  cachedDocument = undefined
}

/**
 * Detect the device capabilities relevant to tier negotiation. SSR-safe:
 * returns an empty set when there is no `document` (server render), so the
 * negotiated tier is deterministic across server and client.
 *
 * The GL probe allocates a context purely to ask "is WebGL available?"; it is
 * released immediately via `WEBGL_lose_context` so a page full of cinematic
 * surfaces never exhausts the browser's context budget (LQ review #6). The
 * boolean answer is cached for the document's lifetime.
 */
export function detectCapabilities(): GlassCapabilities {
  if (typeof document === "undefined") {
    return {}
  }
  if (cachedCapabilities !== undefined && cachedDocument === document) {
    return cachedCapabilities
  }
  cachedDocument = document
  try {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl")
    if (gl !== null) {
      // Free the probe context immediately — we only needed its existence.
      // `getExtension` is optional-chained so a minimal mock (or a context
      // lacking the extension) never throws.
      const lose = (gl as { getExtension?: (name: string) => unknown }).getExtension?.("WEBGL_lose_context") as
        | { loseContext?: () => void }
        | null
        | undefined
      lose?.loseContext?.()
    }
    cachedCapabilities = { webgl: gl !== null }
  } catch {
    cachedCapabilities = { webgl: false }
  }
  return cachedCapabilities
}

/**
 * Negotiate the glass rendering tier and return the props a surface needs.
 * Returns the SSR-safe `"standard"` tier by default; upgrades to
 * `"cinematic"` only when the consumer opts in *and* the detected (or
 * injected) capabilities report WebGL support. The decision itself is the
 * pure {@link negotiateTier} function.
 *
 * WebGL detection is skipped entirely on the standard path and memoised on the
 * cinematic path: the canvas probe runs only when `cinematic` flips on (or the
 * injected capabilities change), never once per render, so a tree of cinematic
 * surfaces never re-allocates a canvas on unrelated re-renders.
 *
 * @see §04 — tier negotiation
 * @see ADR-0004 — cinematic tier behind the v0.1 flag; surface style is the
 *   composed `--lq-glass-*` custom properties
 */
export function useGlass(options: UseGlassOptions = {}): UseGlassResult {
  const cinematic = options.cinematic ?? CINEMATIC_FLAG_DEFAULT
  const injected = options.capabilities
  const webgl = useMemo(() => {
    if (!cinematic) {
      return false
    }
    return (injected ?? detectCapabilities()).webgl === true
  }, [cinematic, injected])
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
    const tier = negotiateTier({ cinematic, capabilities: { webgl } })
    return {
      tier,
      missingRoot,
      props: {
        className: className ? `lq-glass ${className}` : "lq-glass",
        "data-tier": tier,
        "data-glass-material": material,
        "data-glass-perf": perf,
        style: consumerStyle ? { ...STANDARD_SURFACE_VARS, ...consumerStyle } : STANDARD_SURFACE_VARS,
      },
    }
  }, [cinematic, webgl, className, consumerStyle, material, perf, missingRoot])
}
