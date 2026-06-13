/**
 * Shared contracts for the CSS/SVG glass engine.
 *
 * @see §24 — Glass component library · the v2 engine model (bible)
 * @see ADR-0004 — Glass engine styling (token-backed CSS, no inline style)
 * @see ADR-0011 — CSS/SVG only, no capture
 */

/**
 * A layer's CSS contribution, expressed as a map of `--lq-glass-*` custom
 * properties to `var(--lq-*)` token references (or unitless values). Raw
 * `px`/`em`/`pt` and literal colors are forbidden here (ADR-0003); the
 * shipped `glass.css` consumes these properties by class.
 */
export type LayerStyle = Record<`--lq-glass-${string}`, string>

/**
 * One compositing layer of the glass stack. Each `L1`–`L3` module exports a
 * single value of this shape; {@link GlassLayer.vars} returns the layer's
 * token-backed custom-property contribution without mutating shared state.
 */
export interface GlassLayer {
  /** Stable identifier, e.g. `"l3-gradient"`. */
  readonly id: string
  /** Position in the three-layer stack (§24.3). */
  readonly level: 1 | 2 | 3
  /** Whether the layer renders identically on the server (no canvas/GPU). */
  readonly ssrSafe: boolean
  /** Produce the layer's token-backed custom-property contribution. */
  vars(): LayerStyle
}
