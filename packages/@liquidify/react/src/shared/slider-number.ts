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

/** Normalize finite bounds without overflowing opposite extreme values. */
export const sliderFraction = (value: number, lo: number, hi: number): number => {
  const span = hi - lo
  if (span <= 0) return 0
  return Number.isFinite(span) ? (value - lo) / span : (value / 2 - lo / 2) / (hi / 2 - lo / 2)
}

/** Resolve the APG keyboard request before ordinary quantization/clamping. */
export const sliderKeyValue = (key: string, current: number, lo: number, hi: number, step: number): number | null => {
  const span = hi - lo
  const stepDelta = step > 0 ? step : span * 0.01
  const pageDelta = step > 0 ? Math.max(2, Math.ceil((span * 0.1) / step)) * step : span * 0.1
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return current + stepDelta
    case "ArrowLeft":
    case "ArrowDown":
      return current - stepDelta
    case "Home":
      return lo
    case "End":
      return hi
    case "PageUp":
      return current + pageDelta
    case "PageDown":
      return current - pageDelta
    default:
      return null
  }
}
