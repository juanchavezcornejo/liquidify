"use client"

/**
 * positioning — the one anchored-overlay geometry layer of the
 * `@liquidify/react` package (audit §6.3, decided §16.9).
 *
 * Every anchored surface (Popup, and everything composed on it: ActionSheet,
 * ContextMenu, Picker's menu) resolves its floating geometry here, so
 * collision handling behaves identically across the library. The engine is
 * `@floating-ui/dom` (the proven library was preferred over an in-house
 * placement matrix — §16.9): `computePosition` with the `offset` → `flip` →
 * `shift` → `size` middleware stack plus `autoUpdate` for scroll / resize /
 * mutation tracking.
 *
 * The layer owns:
 * - **logical placement** — `"start"` / `"end"` resolve against the document
 *   direction ({@link resolveLogicalSide}), so RTL mirrors for free;
 * - **collision flip** — the requested side flips to its opposite when the
 *   panel does not fit;
 * - **shift + viewport padding** — the panel slides along the alignment axis
 *   to stay inside the viewport with {@link COLLISION_PADDING_PX} of breathing
 *   room;
 * - **available size** — the space left on the resolved side, reported so the
 *   consumer can stamp `--lq-*-available-width/height` and let long content
 *   scroll instead of overflowing;
 * - **cross-axis alignment** — `align: "start" | "center" | "end"` seats the
 *   panel edge on the anchor edge (Picker's corner placement) instead of
 *   centring it;
 * - **caret tracking** — with a `caret` element supplied, every pass reports
 *   the panel-relative caret centre so the nub keeps pointing at the anchor
 *   after alignment and shift.
 *
 * Consumers receive plain numbers via a callback and stamp them on their own
 * element (the ADR-0003 carve-out: runtime viewport coordinates have no token
 * form and are stamped through the DOM API).
 */
import { arrow, autoUpdate, computePosition, flip, offset, type Placement, shift, size } from "@floating-ui/dom"

/** A physical side of the anchor the panel can sit on. */
export type PhysicalSide = "top" | "bottom" | "left" | "right"

/** A requested side: physical, or logical (`start`/`end` resolve against `dir`). */
export type LogicalSide = PhysicalSide | "start" | "end"

/**
 * Cross-axis alignment of the panel against the anchor. `"center"` centres the
 * panel on the anchor; `"start"` / `"end"` seat the panel's matching edge on
 * the anchor's matching edge (for `top`/`bottom` sides these are logical —
 * the engine mirrors them under `dir="rtl"`; for `left`/`right` sides,
 * start = top, end = bottom).
 */
export type Alignment = "start" | "center" | "end"

/**
 * The default gap between the anchor edge and the panel edge, in px.
 * Mirrors the `--lq-space-8` nudge the popup CSS used before the geometry
 * layer owned positioning.
 */
export const ANCHOR_GAP_PX = 8

/** The default viewport collision padding, in px (§6.3 contract). */
export const COLLISION_PADDING_PX = 8

/**
 * Resolve a logical side against the effective document direction.
 *
 * Direction is read from the nearest `[dir]` ancestor of `el` (falling back to
 * `<html dir>`, then LTR) — the same resolution HTML itself applies. Physical
 * sides pass through untouched.
 */
export const resolveLogicalSide = (side: LogicalSide, el: Element | null): PhysicalSide => {
  if (side !== "start" && side !== "end") return side
  const dir =
    el?.closest("[dir]")?.getAttribute("dir") ??
    (typeof document !== "undefined" ? document.documentElement.getAttribute("dir") : null)
  const isRtl = dir?.toLowerCase() === "rtl"
  if (side === "start") return isRtl ? "right" : "left"
  return isRtl ? "left" : "right"
}

/** One resolved anchored position, delivered on every geometry pass. */
export interface AnchoredPosition {
  /** Viewport x of the panel's top-left corner, px (after flip + shift). */
  readonly x: number
  /** Viewport y of the panel's top-left corner, px (after flip + shift). */
  readonly y: number
  /** The RESOLVED physical side after collision flip. */
  readonly side: PhysicalSide
  /** Space available to the panel on the resolved side, px. */
  readonly availableWidth: number
  /** Space available to the panel on the resolved side, px. */
  readonly availableHeight: number
  /**
   * Panel-relative x of the caret's CENTRE, px — the point on the panel's
   * horizontal axis nearest the anchor centre after alignment + shift — or
   * `null` when no caret element was supplied / the resolved side is
   * horizontal (`left`/`right`, where the caret rides the y axis instead).
   */
  readonly caretX: number | null
  /** Panel-relative y of the caret's centre, px (see {@link AnchoredPosition.caretX}). */
  readonly caretY: number | null
}

/** Options for {@link observeAnchoredPosition}. */
export interface ObserveAnchoredPositionOptions {
  /** The requested physical side (resolve logical sides first). */
  readonly side: PhysicalSide
  /** Cross-axis alignment against the anchor. @defaultValue `"center"` */
  readonly align?: Alignment
  /** Main-axis gap between anchor and panel, px. @defaultValue {@link ANCHOR_GAP_PX} */
  readonly gap?: number
  /** Viewport collision padding, px. @defaultValue {@link COLLISION_PADDING_PX} */
  readonly padding?: number
  /**
   * The caret nub inside the panel, when the consumer renders one. Enables the
   * engine's arrow middleware so every pass reports the caret coordinate that
   * keeps the nub pointing at the anchor even after a shift() adjustment.
   */
  readonly caret?: HTMLElement | null
  /** Receives every resolved position (initial + every reflow). */
  readonly onPosition: (position: AnchoredPosition) => void
}

/**
 * Anchor `panel` to `anchor` and keep the geometry current until the returned
 * cleanup runs. Fires `onPosition` with the resolved position immediately and
 * again on every scroll / resize / element-resize that moves the anchor.
 *
 * The engine's observer-driven refinements (`ResizeObserver` /
 * `IntersectionObserver`) are enabled only where those globals exist, so the
 * layer runs identically under jsdom and SSR-adjacent environments.
 */
export const observeAnchoredPosition = (
  anchor: HTMLElement,
  panel: HTMLElement,
  {
    side,
    align = "center",
    gap = ANCHOR_GAP_PX,
    padding = COLLISION_PADDING_PX,
    caret,
    onPosition,
  }: ObserveAnchoredPositionOptions,
): (() => void) => {
  let disposed = false

  // The engine placement string: a bare side centres the panel; `-start` /
  // `-end` seat the matching edges (flip preserves the alignment when it
  // swaps the side).
  const placement: Placement = align === "center" ? side : `${side}-${align}`

  const update = async (): Promise<void> => {
    let availableWidth = 0
    let availableHeight = 0
    const {
      x,
      y,
      placement: resolved,
      middlewareData,
    } = await computePosition(anchor, panel, {
      strategy: "fixed",
      placement,
      middleware: [
        offset(gap),
        flip({ padding }),
        shift({ padding }),
        size({
          padding,
          apply: ({ availableWidth: w, availableHeight: h }) => {
            availableWidth = w
            availableHeight = h
          },
        }),
        // Arrow LAST: it must see the shift()-adjusted coordinates so the
        // caret keeps pointing at the anchor after a viewport-edge slide.
        ...(caret != null ? [arrow({ element: caret })] : []),
      ],
    })
    if (disposed) return
    // The middleware reports the caret's top-left offset on the cross axis;
    // re-centre it (+half the nub's untransformed box) so the consumer can
    // seat the caret's centre directly.
    const caretData = middlewareData.arrow
    onPosition({
      x,
      y,
      side: resolved.split("-")[0] as PhysicalSide,
      availableWidth,
      availableHeight,
      caretX: caret != null && caretData?.x !== undefined ? caretData.x + caret.offsetWidth / 2 : null,
      caretY: caret != null && caretData?.y !== undefined ? caretData.y + caret.offsetHeight / 2 : null,
    })
  }

  const stop = autoUpdate(anchor, panel, () => void update(), {
    elementResize: typeof ResizeObserver === "function",
    layoutShift: typeof IntersectionObserver === "function",
  })
  return () => {
    disposed = true
    stop()
  }
}
