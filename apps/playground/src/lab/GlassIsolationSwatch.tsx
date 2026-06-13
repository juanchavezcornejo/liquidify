/**
 * Glass isolation swatch — Tier-2 per-axis grading subject (visual-fidelity
 * lifecycle plan).
 *
 * A single {@link GlassPrimitive} pane that can suppress all but one engine
 * layer, so a screenshot baseline captures *one* visual axis at a time:
 *
 *   - `refraction` (L1) — only the SVG displacement warp survives;
 *   - `frost`      (L2) — only `backdrop-filter: blur() saturate()` survives;
 *   - `tintRim`    (L3) — only the fill/tint + specular rim survive;
 *   - `composite`        — all layers (the control).
 *
 * Isolation is done by overriding the engine's `--lq-glass-*` custom properties
 * inline (and `box-shadow` for the L3 rim). These overrides are raw values
 * (`0px`, `none`, `transparent`) but live in the playground app, not package
 * source, so they sit outside the ADR-0003 token policy (the Lab uses raw px
 * inline throughout).
 *
 * Why this kills whack-a-mole: a baseline lives under
 * `…/<isolate>/<platform>-<material>-<perf>.png`, so retuning `saturate` only
 * diffs `frost/*`, a material multiplier only diffs `refraction/<material>`,
 * and the tint only diffs `tintRim/*`. One parameter → one baseline slice.
 */
import { type GlassMaterial, type GlassPerf, GlassPrimitive } from "@liquidify/glass"
import type { CSSProperties, ReactElement } from "react"

/** The engine layer a swatch isolates, or `composite` for the full stack. */
export type IsolateMode = "composite" | "refraction" | "frost" | "tintRim"

export const ISOLATE_MODES = ["composite", "refraction", "frost", "tintRim"] as const satisfies readonly IsolateMode[]

// Per-mode overrides that neutralise the *other* layers. Custom properties are
// the engine's own seams (glass.css reads them); `boxShadow` overrides the L3
// specular+rim declaration wholesale. Cast once: CSSProperties has no index
// signature for `--*` keys, but React forwards them verbatim.
const ISOLATION_OVERRIDES: Record<IsolateMode, CSSProperties> = {
  composite: {},
  // L1 only: drop blur+saturate (L2), fill/tint and rim (L3).
  refraction: {
    "--lq-glass-blur": "0px",
    "--lq-glass-saturate": "1",
    "--lq-glass-fill-0": "transparent",
    "--lq-glass-tint": "transparent",
    boxShadow: "none",
  } as CSSProperties,
  // L2 only: drop the refraction filter (L1), fill/tint and rim (L3).
  frost: {
    "--lq-glass-filter": "none",
    "--lq-glass-fill-0": "transparent",
    "--lq-glass-tint": "transparent",
    boxShadow: "none",
  } as CSSProperties,
  // L3 only: drop the refraction filter (L1) and blur+saturate (L2).
  tintRim: {
    "--lq-glass-filter": "none",
    "--lq-glass-blur": "0px",
    "--lq-glass-saturate": "1",
  } as CSSProperties,
}

const SWATCH_BASE: CSSProperties = {
  display: "grid",
  placeItems: "center",
  width: "260px",
  height: "150px",
  borderRadius: "24px",
  // System label so the pane reads as a real surface over the backdrop; the
  // grading eye is on the glass, not the text.
  fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  fontSize: "15px",
  fontWeight: 600,
}

export interface GlassPaneProps {
  /**
   * Material tier under test. Drives `data-glass-material`. Omit to inherit the
   * settable default (the `Lab material` toolbar global / enclosing
   * `<Material default>`) — `useGlass` treats `undefined` as "not provided".
   */
  readonly material?: GlassMaterial
  /** Perf budget under test. Drives `data-glass-perf` (filter id selection). */
  readonly perf?: GlassPerf
  /** Which engine layer to isolate. Defaults to the full composite. */
  readonly isolate?: IsolateMode
  /** Override the pane label (defaults to `material · isolate`). */
  readonly label?: string
}

/**
 * The bare glass pane — one {@link GlassPrimitive} with the isolation overrides
 * applied, no surrounding layout. Reused by the full-bleed isolation swatch and
 * by the fidelity board, so the graded surface and the regression subject can
 * never drift apart.
 */
export const GlassPane = ({ material, perf = "high", isolate = "composite", label }: GlassPaneProps): ReactElement => {
  return (
    <GlassPrimitive material={material} perf={perf} style={{ ...SWATCH_BASE, ...ISOLATION_OVERRIDES[isolate] }}>
      <span aria-hidden="true">{label ?? `${material ?? "default"} · ${isolate}`}</span>
    </GlassPrimitive>
  )
}

export type GlassIsolationSwatchProps = GlassPaneProps

/**
 * One glass pane isolating a single engine layer, centered full-bleed so the
 * Playwright capture frames it against the toolbar-selected Lab background.
 */
export const GlassIsolationSwatch = ({
  material,
  perf = "high",
  isolate = "composite",
}: GlassIsolationSwatchProps): ReactElement => {
  return (
    <div
      data-glass-isolation="swatch"
      data-isolate={isolate}
      style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "48px" }}
    >
      <GlassPane material={material} perf={perf} isolate={isolate} />
    </div>
  )
}
