/**
 * direction — the effective document-direction reader shared by the geometry
 * layers of `@liquidify/react` (audit §6.3 RTL convention, Phase 3).
 *
 * Both the anchored-overlay positioning layer (logical `start` / `end` sides,
 * {@link resolveLogicalSide}) and the Slider pointer-to-value mapping must
 * resolve against the effective document direction so RTL mirrors for free.
 * This is that single reader, kept out of `positioning.ts` so a consumer that
 * only needs the direction (Slider) does not pull the `@floating-ui/dom`
 * dependency into its bundle.
 *
 * Connected elements use the browser's resolved direction, including CSS
 * inheritance and `dir="auto"`. Detached elements use explicit attributes.
 */

/** The effective writing direction of an element's subtree. */
export type Direction = "ltr" | "rtl"

/**
 * Resolve the effective document direction for `el` from computed style,
 * falling back to the nearest `[dir]`, then `<html dir>`, then `"ltr"`. A `null` element (not
 * yet mounted / SSR) resolves from `<html dir>` when a document exists, else
 * `"ltr"`.
 */
export const resolveDirection = (el: Element | null): Direction => {
  if (el?.isConnected) {
    const computed = el.ownerDocument.defaultView?.getComputedStyle(el).direction
    if (computed === "rtl" || computed === "ltr") return computed
  }
  const dir =
    el?.closest("[dir]")?.getAttribute("dir") ??
    (typeof document !== "undefined" ? document.documentElement.getAttribute("dir") : null)
  return dir?.toLowerCase() === "rtl" ? "rtl" : "ltr"
}

/** Convenience predicate: `true` when {@link resolveDirection} is `"rtl"`. */
export const isRtl = (el: Element | null): boolean => resolveDirection(el) === "rtl"
