"use client"

import type { LiquidLens } from "@liquidify/glass"
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react"
import { measureStrip, offsetOf } from "./strip-geometry"

const TRACK = ".lq-tabs-indicator-track"
const CELL = ".lq-tabs-tab"

/** Keep measured strip geometry attached to the committed selection, not a request. */
export function useStripIndicator(
  bar: RefObject<HTMLElement | null>,
  lens: LiquidLens | null,
  selectedIndex: number,
  drag: RefObject<{ active: boolean }>,
): () => void {
  const committed = useRef({ lens, selectedIndex })
  const previous = useRef<{ lens: LiquidLens; index: number; geometry: string } | null>(null)
  const place = useCallback(
    (force = false): void => {
      const { lens, selectedIndex: index } = committed.current
      if (lens === null || index < 0) {
        previous.current = null
        return
      }
      if (drag.current.active) return
      const metrics = measureStrip(bar.current, TRACK, CELL)
      if (metrics === null) return
      const geometry = metrics.rects.map((rect) => `${rect.left - metrics.trackLeft}:${rect.width}`).join(";")
      const last = previous.current
      const sameSelection = last?.lens === lens && last.index === index
      if (!force && sameSelection && last.geometry === geometry) return
      lens.moveTo(offsetOf(index, metrics), { immediate: !force && (last?.lens !== lens || sameSelection) })
      previous.current = { lens, index, geometry }
    },
    [bar, drag],
  )

  // Layout effects run after the actual parent commit, including accepted or
  // delayed controlled values. A rejected request cannot become the rest target.
  useLayoutEffect(() => {
    committed.current = { lens, selectedIndex }
    place()
  })

  // Rebind after commits so replacement cells and tab/nav roots are observed.
  useEffect(() => {
    const target = bar.current
    if (target === null) return
    const retarget = (): void => place()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(retarget)
    resize?.observe(target)
    const track = target.querySelector(TRACK)
    if (track !== null) resize?.observe(track)
    for (const cell of target.querySelectorAll(CELL)) resize?.observe(cell)
    // Direction can change through an inherited class/style without resizing.
    const direction = new MutationObserver(retarget)
    for (let ancestor: HTMLElement | null = target; ancestor !== null; ancestor = ancestor.parentElement) {
      direction.observe(ancestor, { attributes: true, attributeFilter: ["dir", "class", "style"] })
    }
    return () => {
      resize?.disconnect()
      direction.disconnect()
    }
  })

  return useCallback(() => place(true), [place])
}
