import type { GlassCapabilities, GlassTier } from "./types"

/** Inputs to the pure tier decision. */
export interface TierDecisionInput {
  /** Consumer opt-in to the cinematic (L4) tier. */
  readonly cinematic: boolean
  /** Detected device capabilities; absent (or `webgl: false`) on the server. */
  readonly capabilities: GlassCapabilities
}

/**
 * Decide the glass rendering tier. Pure: maps the cinematic flag and the
 * detected capabilities to a {@link GlassTier} with no side effects. Returns
 * `"cinematic"` only when the consumer opted in *and* the device reports
 * WebGL support; every other combination resolves to the SSR-safe
 * `"standard"` tier (L1–L3).
 *
 * @see ADR-0004 — tier negotiation is a pure function consumed by `useGlass`
 */
export function negotiateTier(input: TierDecisionInput): GlassTier {
  return input.cinematic && input.capabilities.webgl === true ? "cinematic" : "standard"
}
