import { useMemo } from "react"
import { negotiateTier } from "./tier-negotiation"
import type { GlassCapabilities, GlassTier } from "./types"

/**
 * Default state of the cinematic feature flag. The opt-in L4 WebGL tier stays
 * off at v0.1 (ADR-0004) until the shader pipeline ships.
 */
export const CINEMATIC_FLAG_DEFAULT = false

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
   * class's CSS — the token cascade `glass.css` reads (ADR-0004). No inline
   * style is involved, so the override path stays ADR-0003 clean.
   */
  readonly className?: string
}

/** Props a surface element spreads to adopt the negotiated glass styling. */
export interface GlassSurfaceProps {
  /** The `lq-glass` class consumed by `glass.css`. */
  readonly className: string
  /** The negotiated tier, surfaced for the deferred L4 pass. */
  readonly "data-tier": GlassTier
}

/** Result of {@link useGlass}. */
export interface UseGlassResult {
  /** The negotiated rendering tier. */
  readonly tier: GlassTier
  /** Spreadable props for the glass surface element. */
  readonly props: GlassSurfaceProps
}

/**
 * Detect the device capabilities relevant to tier negotiation. SSR-safe:
 * returns an empty set when there is no `document` (server render), so the
 * negotiated tier is deterministic across server and client.
 */
export function detectCapabilities(): GlassCapabilities {
  if (typeof document === "undefined") {
    return {}
  }
  try {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl")
    return { webgl: gl !== null }
  } catch {
    return { webgl: false }
  }
}

/**
 * Negotiate the glass rendering tier and return the props a surface needs.
 * Returns the SSR-safe `"standard"` tier by default; upgrades to
 * `"cinematic"` only when the consumer opts in *and* the detected (or
 * injected) capabilities report WebGL support. The decision itself is the
 * pure {@link negotiateTier} function.
 *
 * WebGL detection is skipped entirely on the standard path: a canvas is only
 * allocated when `cinematic` is requested, so the common case (every standard
 * surface) never touches the DOM probe regardless of how many surfaces mount.
 *
 * @see §04 — tier negotiation
 * @see ADR-0004 — cinematic tier behind the v0.1 flag
 */
export function useGlass(options: UseGlassOptions = {}): UseGlassResult {
  const cinematic = options.cinematic ?? CINEMATIC_FLAG_DEFAULT
  const webgl = cinematic && (options.capabilities ?? detectCapabilities()).webgl === true
  const className = options.className
  return useMemo<UseGlassResult>(() => {
    const tier = negotiateTier({ cinematic, capabilities: { webgl } })
    return {
      tier,
      props: { className: className ? `lq-glass ${className}` : "lq-glass", "data-tier": tier },
    }
  }, [cinematic, webgl, className])
}
