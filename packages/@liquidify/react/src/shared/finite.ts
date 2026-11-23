/**
 * Finite-number guards shared by the numeric value-model controls (Slider,
 * Stepper, ProgressIndicator).
 *
 * a11y-critical: an unguarded NaN / ±Infinity numeric prop poisons the
 * clamp/quantise math into `aria-valuenow="NaN"` or a NaN fill width — the A9
 * defect class. The three controls each hand-rolled the same coerce-then-clamp
 * dance; this is its single, tested home (A9 consolidation, B12).
 *
 * Pure and side-effect-free by design. A developer-facing `warnOnce` for
 * invalid props is intentionally NOT here: a browser-surfaced warning needs
 * `console.*`, which the `no_debug_statements` gate bars — adding a dev-warning
 * layer is a separate, gated decision. Internal only; not re-exported from the
 * package barrel.
 */

/**
 * Return `n` when it is a finite number, else `fallback`. Handles `undefined`
 * (an optional numeric prop) and NaN / ±Infinity in one place, so a raw prop is
 * safe to do arithmetic with: `coerceFinite(min, 0)`.
 */
export function coerceFinite(n: number | undefined, fallback: number): number {
  return typeof n === "number" && Number.isFinite(n) ? n : fallback
}

/**
 * Clamp `n` into `[lo, hi]`, but only when `n` is finite; a non-finite `n`
 * returns `fallback` (default `lo`) rather than letting NaN / ±Infinity escape
 * the bound. `lo` / `hi` may themselves be ±Infinity (an unbounded control) — a
 * finite `n` then passes through unclamped, exactly as plain `Math.max/min`
 * would, so a value-model that is finite-coerced upstream is unaffected.
 */
export function clampFinite(n: number, lo: number, hi: number, fallback: number = lo): number {
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback
}

/**
 * Position a value within finite, sorted bounds. Preserve the ordinary
 * subtraction path; halve operands only when opposite-sign endpoints overflow
 * their span. Endpoint checks retain exact 0/1 and zero spans resolve to 0.
 * Callers coerce and sort their public numeric inputs before using this helper.
 */
export function finiteRangeFraction(value: number, lo: number, hi: number): number {
  if (lo === hi || value <= lo) return 0
  if (value >= hi) return 1
  const span = hi - lo
  const fraction = Number.isFinite(span) ? (value - lo) / span : (value / 2 - lo / 2) / (hi / 2 - lo / 2)
  return clampFinite(fraction, 0, 1)
}
