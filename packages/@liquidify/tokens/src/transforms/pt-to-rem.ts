/**
 * HIG-pt → rem transform (LQ-302).
 *
 * Converts Apple HIG pt source values to rem outputs at the standard
 * 16px root (1pt = 1/16 rem). Handles three token shapes:
 *
 * - `"8pt"` string → `"0.5rem"`
 * - `8` numeric → `"0.5rem"` (legacy, prefer the string form)
 * - `"0 1pt 3pt rgba(0,0,0,0.12)"` composite → substitutes each
 *   pt occurrence, keeping the rest of the string intact
 *
 * Non‑pt values (colors, durations, easing curves, unitless numbers)
 * are returned unchanged — the filter fires only when `$value` is a
 * string containing `pt` or a raw number.
 *
 * @see ADR-0003 — rem-primary unit policy
 * @see LQ-302 · HIG-pt → rem transform
 *
 * @public
 */

/** 1pt = 1/16 rem at the standard 16px root. */
export const PT_REM_RATIO = 1 / 16;

/** Regex that matches a pt number (integer or decimal) in a value string. */
const PT_VALUE_RE = /(\d+(?:\.\d+)?)pt/g;

/**
 * Convert a single pt value to a rem string.
 *
 * @param ptValue - The numeric pt value (e.g. 8, 0.5, -0.24)
 * @returns The rem-equivalent string (e.g. `"0.5rem"`)
 */
function ptToRemValue(ptValue: number): string {
  return `${ptValue * PT_REM_RATIO}rem`;
}

/**
 * Transform a token value from pt to rem.
 *
 * Accepts a DTCG‑shape `$value` (string or number) and returns the
 * rem‑converted string. Non‑pt strings and non‑numeric values are
 * returned as‑is.
 *
 * @param tokenValue - The `$value` (or legacy `value`) field of a token
 * @returns The transformed value
 *
 * @example
 * ```ts
 * ptToRem('8pt');      // '0.5rem'
 * ptToRem(16);          // '1rem'
 * ptToRem('0 1pt 3pt rgba(0,0,0,0.12)'); // '0 0.0625rem 0.1875rem rgba(0,0,0,0.12)'
 * ptToRem('#ffffff');   // '#ffffff'
 * ptToRem('150ms');     // '150ms'
 * ptToRem(400);         // '25rem'  (callers should filter font-weight out of
 *                       //            the dimensional path — see ptToRemFilter)
 * ```
 */
export function ptToRem(tokenValue: string | number): string {
  if (typeof tokenValue === 'number') {
    return ptToRemValue(tokenValue);
  }
  if (tokenValue.includes('pt')) {
    return tokenValue.replace(PT_VALUE_RE, (_match, num: string) =>
      ptToRemValue(Number.parseFloat(num)),
    );
  }
  return tokenValue;
}

/**
 * Predicate: should this token be passed through the pt→rem transform?
 *
 * Returns `true` when `$value` is a string containing `pt` or a raw
 * number. The SD config wires this as the transform filter so only
 * dimensional tokens are converted.
 *
 * @param tokenValue - The `$value` (or legacy `value`) field of a token
 */
export function ptToRemFilter(tokenValue: unknown): boolean {
  if (typeof tokenValue === 'number') return true;
  if (typeof tokenValue === 'string' && tokenValue.includes('pt')) return true;
  return false;
}
