import type { GlassCapabilities, GlassTier } from "../../types"

/** Inputs to the pure L4 render-vs-fallback decision. */
export interface L4RenderInput {
  /** The negotiated tier (from {@link negotiateTier} / {@link useGlass}). */
  readonly tier: GlassTier
  /** Detected device capabilities; `webgl` absent/false on the server. */
  readonly capabilities: GlassCapabilities
  /** Whether this is a server render. Omitted = client-side. */
  readonly ssr?: boolean
}

/** Outcome: paint the WebGL refraction, or fall back to the L1–L3 CSS stack. */
export type L4RenderDecision = "l4" | "fallback"

/**
 * Decide whether the L4 canvas should paint WebGL refraction or stay invisible
 * and let the L1–L3 CSS stack show through. Pure (ADR-0010): paints only when
 * the tier is cinematic, the device reports WebGL, and we are not server-
 * rendering. Every other combination falls back silently.
 */
export function decideL4Render(input: L4RenderInput): L4RenderDecision {
  if (input.ssr === true) return "fallback"
  if (input.tier !== "cinematic") return "fallback"
  return input.capabilities.webgl === true ? "l4" : "fallback"
}
