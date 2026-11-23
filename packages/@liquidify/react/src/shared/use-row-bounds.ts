"use client"

/**
 * Publish a multiline text surface's runtime row bounds to CSS.
 *
 * The bounds come from props, so they are runtime numbers rather than design
 * tokens and cannot live in `styles.css`. They are written onto the wrapper
 * element as `--lq-*` custom properties through the DOM API rather than a JSX
 * `style` prop, which keeps the component ADR-0003 clean (only `--lq-*` custom
 * -property writes are permitted, and only via the engine surface) while the
 * CSS layer still resolves the actual height from them.
 *
 * Extracted from TextField so TextEditor resolves its height through the same
 * mechanism instead of a second copy (audit §16.3 shared-internals rule).
 *
 * @see ADR-0003 — tokens-only styling
 */
import { type RefObject, useLayoutEffect } from "react"
import type { RowBounds } from "./row-bounds"

/**
 * Write `<prefix>-min` / `<prefix>-max` custom properties onto `rootRef`'s
 * element, or remove both when `bounds` is `null` (the single-line branch of a
 * surface that can render either way).
 *
 * @param rootRef - Ref to the wrapper element the CSS selectors read from.
 * @param prefix - Custom-property stem, e.g. `"--lq-text-editor-rows"`.
 * @param bounds - Sanitised row bounds, or `null` to clear the properties.
 *
 * @example
 * ```tsx
 * useRowBounds(rootElRef, "--lq-text-editor-rows", { min: 6, max: 12 })
 * // → style="--lq-text-editor-rows-min: 6; --lq-text-editor-rows-max: 12"
 * ```
 */
export const useRowBounds = (
  rootRef: RefObject<HTMLElement | null>,
  prefix: `--lq-${string}-rows`,
  bounds: RowBounds | null,
): void => {
  const min = bounds?.min ?? null
  const max = bounds?.max ?? null
  useLayoutEffect(() => {
    const el = rootRef.current
    if (el === null) return
    if (min === null) {
      el.style.removeProperty(`${prefix}-min`)
    } else {
      el.style.setProperty(`${prefix}-min`, String(min))
    }
    if (max === null) {
      el.style.removeProperty(`${prefix}-max`)
    } else {
      el.style.setProperty(`${prefix}-max`, String(max))
    }
  }, [rootRef, prefix, min, max])
}
