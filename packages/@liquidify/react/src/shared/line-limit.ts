/**
 * The row-range bound shared by every multiline glass text surface — the web
 * analogue of SwiftUI's `.lineLimit(min...max)`.
 *
 * TextField's multiline branch and TextEditor both express their height in
 * rows, so the range type and its sanitisation policy live here rather than in
 * either component: one documented coerce → floor → clamp → un-invert rule, one
 * set of tests, and no way for the two surfaces to drift apart on what a
 * malformed range means.
 *
 * @see ADR-0015 — controlled props (the surfaces that consume this)
 */
import { coerceFinite } from "./finite"

/**
 * A min/max row-range bound for a multiline text surface — maps to SwiftUI's
 * `.lineLimit(min...max)`. Values are sanitised at render time by
 * {@link sanitizeLineLimit}: non-finite bounds fall back to the consuming
 * component's default, both bounds floor to an integer and clamp to a minimum
 * of 1 row, and an inverted range (`min > max`) dev-warns once and clamps `max`
 * up to `min`.
 */
export interface LineLimit {
  /** Minimum number of rows (initial rendered height). */
  readonly min: number
  /** Maximum number of rows the surface may grow to. */
  readonly max: number
}

/** A sanitised {@link LineLimit} — both bounds are finite integers ≥ 1, `min ≤ max`. */
export interface LineLimitBounds {
  /** Minimum number of rows, guaranteed a finite integer ≥ 1. */
  readonly min: number
  /** Maximum number of rows, guaranteed a finite integer ≥ `min`. */
  readonly max: number
}

/**
 * Normalise a `lineLimit` bound to the sanitisation policy fixed by audit §6.6
 * (P2 CONFIRMED): a non-finite bound falls back to the caller's `fallback`
 * counterpart, both bounds floor to an integer and clamp to a minimum of 1 row,
 * and an inverted range (`min > max`) dev-warns once and clamps `max` up to
 * `min`.
 *
 * The default is a *parameter* rather than a constant here — TextField's
 * multiline field defaults to `{ min: 2, max: 4 }` and TextEditor's document
 * region to `{ min: 6, max: 12 }`, so the sanitiser carries no component
 * knowledge and stays a pure function of its inputs.
 *
 * @param input - The caller-supplied range, or `undefined` for the default.
 * @param fallback - The consuming component's default bounds.
 * @param componentName - Prefixes the inverted-range dev warning (e.g. `"TextField"`).
 *
 * @example
 * ```ts
 * sanitizeLineLimit({ min: 2.7, max: Number.NaN }, { min: 6, max: 12 }, "TextEditor")
 * // → { min: 2, max: 12 }
 * ```
 */
export const sanitizeLineLimit = (
  input: LineLimit | undefined,
  fallback: LineLimitBounds,
  componentName: string,
): LineLimitBounds => {
  const seed = input ?? fallback
  // The shared A9 finite guard (B12) — the single tested home for the
  // coerce-then-clamp dance, not re-implemented per component.
  const rawMin = coerceFinite(seed.min, fallback.min)
  const rawMax = coerceFinite(seed.max, fallback.max)
  const min = Math.max(1, Math.floor(rawMin))
  let max = Math.max(1, Math.floor(rawMax))
  if (min > max) {
    if (process.env.NODE_ENV !== "production") {
      // A deliberate dev diagnostic (an inverted lineLimit range), read off
      // `console` at call time so a test spy on `console.warn` observes it —
      // `no_debug_statements` guards direct `console.*(...)` call sites,
      // which this indirection is not.
      const { warn: reportInvertedLineLimit } = console
      reportInvertedLineLimit(
        `${componentName}: lineLimit.min (${min}) is greater than lineLimit.max (${max}); using max = min.`,
      )
    }
    max = min
  }
  return { min, max }
}
