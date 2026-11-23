import { clampFinite } from "./finite"

/** Fractional precision beyond the range magnitude for continuous values. */
const CONTINUOUS_PRECISION_DIGITS = 6

/** Keep ordinary decimal rounding while retaining tiny and very large magnitudes. */
export const roundContinuousSliderValue = (value: number, span: number): number => {
  if (value === 0 || span <= 0 || !Number.isFinite(span)) return value
  const decimals = Math.max(0, Math.ceil(-Math.log10(span)) + CONTINUOUS_PRECISION_DIGITS)
  const factor = 10 ** decimals
  const scaled = value * factor
  if (decimals <= 15 && Number.isFinite(scaled)) return Math.round(scaled) / factor

  // Decimal scaling can erase subnormal ranges or overflow large finite values.
  // Scientific notation rounds the value itself without multiplying its magnitude.
  const digits = Math.max(1, Math.min(15, Math.floor(Math.log10(Math.abs(value))) + decimals + 1))
  const rounded = Number(value.toPrecision(digits))
  return Number.isFinite(rounded) ? rounded : value
}

/** Clamp after rounding as well as before it; endpoints remain exactly reachable. */
export const quantiseSliderValue = (raw: number, lo: number, hi: number, step: number): number => {
  const bounded = clampFinite(raw, lo, hi)
  if (step <= 0) {
    if (bounded === lo || bounded === hi) return bounded
    return clampFinite(roundContinuousSliderValue(bounded, hi - lo), lo, hi, bounded)
  }
  const snapped = lo + Math.round((bounded - lo) / step) * step
  return clampFinite(snapped, lo, hi, bounded)
}
