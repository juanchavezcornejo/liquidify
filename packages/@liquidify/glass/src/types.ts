/**
 * Shared contracts for the four-layer glass engine.
 *
 * @see §04 — Glass engine architecture (bible)
 * @see ADR-0004 — Glass engine styling (token-backed CSS, no inline style)
 */

/**
 * Negotiated rendering tier. `standard` composites L1–L3 and is SSR-safe;
 * `cinematic` adds the opt-in L4 WebGL pass when the device supports it.
 */
export type GlassTier = "standard" | "cinematic"

/**
 * A layer's CSS contribution, expressed as a map of `--lq-glass-*` custom
 * properties to `var(--lq-*)` token references (or unitless values). Raw
 * `px`/`em`/`pt` and literal colors are forbidden here (ADR-0003); the
 * shipped `glass.css` consumes these properties by class.
 */
export type LayerStyle = Record<`--lq-glass-${string}`, string>

/**
 * Device capabilities relevant to tier negotiation. Injected so the
 * negotiator and `useGlass` stay pure and resolve identically on the
 * server (where capabilities are absent) and the client.
 */
export interface GlassCapabilities {
  /** Whether the runtime can compile and run the L4 WebGL shader. */
  readonly webgl?: boolean
}

/**
 * One compositing layer of the glass stack. Each `L1`–`L4` module exports a
 * single value of this shape; {@link GlassLayer.vars} returns the layer's
 * token-backed custom-property contribution without mutating shared state.
 */
export interface GlassLayer {
  /** Stable identifier, e.g. `"l3-gradient"`. */
  readonly id: string
  /** Position in the four-layer stack (§04). */
  readonly level: 1 | 2 | 3 | 4
  /** Lowest tier that activates this layer. */
  readonly tier: GlassTier
  /** Whether the layer renders identically on the server (no WebGL/canvas). */
  readonly ssrSafe: boolean
  /** Produce the layer's token-backed custom-property contribution. */
  vars(): LayerStyle
}
