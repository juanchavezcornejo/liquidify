/**
 * Shared contracts for the four-layer glass engine.
 *
 * @see §04 — Glass engine architecture (bible)
 */

/**
 * Negotiated rendering tier. `standard` composites L1–L3 and is SSR-safe;
 * `cinematic` adds the opt-in L4 WebGL pass when the device supports it.
 */
export type GlassTier = "standard" | "cinematic"

/**
 * A layer's CSS contribution. Values are `var(--lq-*)` token references or
 * unitless functions only — raw `px`/`em`/`pt` and literal colors are
 * forbidden here (ADR-0003).
 */
export type LayerStyle = Record<string, string>

/**
 * One compositing layer of the glass stack. Each `L1`–`L4` module exports a
 * single value of this shape; {@link build} returns the layer's style
 * contribution without mutating shared state.
 */
export interface GlassLayer {
  /** Stable identifier, e.g. `"l3-specular"`. */
  readonly id: string
  /** Position in the four-layer stack (§04). */
  readonly level: 1 | 2 | 3 | 4
  /** Lowest tier that activates this layer. */
  readonly tier: GlassTier
  /** Whether the layer renders identically on the server (no WebGL/canvas). */
  readonly ssrSafe: boolean
  /** Produce the layer's token-backed CSS contribution. */
  build(): LayerStyle
}
