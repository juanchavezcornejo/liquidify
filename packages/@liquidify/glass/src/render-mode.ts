import type { BackdropType } from "./Backdrop"
import { type GovernorSignals, resolveRenderMode } from "./perf-governor"

/**
 * The three per-frame work levels a surface may run at (§24.6), derived from
 * the declared `<Backdrop type>` × the governor signals — never from
 * inspecting the page (D1):
 *
 * - `idle`        — render once, then stop. No animation loop at all.
 * - `interaction` — loops only for interaction transients (press, drag, the
 *                   pointer-tracked light), auto-stopping at settle. The
 *                   throttled default for `low`.
 * - `live`        — continuous loop permitted (the backdrop changes every
 *                   frame anyway, so re-warping it is free-riding the paint).
 */
export type SurfaceRenderMode = "idle" | "interaction" | "live"

/**
 * Derive the render mode (§24.6). The governor is authoritative: any §24.8
 * downgrade signal (reduced-motion, save-data, low memory, crowding,
 * reduced-transparency) collapses every volatility to `idle` — animation is
 * the first rung the ladder sheds. Otherwise the declared volatility maps
 * directly: `static` → idle, `low` → interaction, `high` → live.
 */
export function deriveRenderMode(backdrop: BackdropType, signals: GovernorSignals): SurfaceRenderMode {
  if (resolveRenderMode("high", signals) !== "animated") return "idle"
  if (backdrop === "static") return "idle"
  return backdrop === "high" ? "live" : "interaction"
}
