"use client"

import { type RefObject, useLayoutEffect } from "react"

/** Measure layout without depending on transforms or the current bar composition. */
export function useNavigationSplitMeasurements(root: RefObject<HTMLDivElement | null>) {
  // offsetHeight measures layout, independent of bar hide/morph transforms.
  // Reconnect after each render because a bar can be replaced or omitted.
  useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const top = element.querySelector<HTMLElement>(":scope > .lq-adaptive-toolbar")
    const bottom = element.querySelector<HTMLElement>(":scope > .lq-adaptive-navigation")
    const back = element.querySelector<HTMLElement>(":scope > .lq-navigation-split-back")
    const sidebarControls = element.querySelector<HTMLElement>(".lq-adaptive-sidebar-controls")
    const measure = () => {
      element.style.setProperty("--app-measured-top", `${top?.offsetHeight ?? 0}px`)
      element.style.setProperty("--app-measured-bottom", `${bottom?.offsetHeight ?? 0}px`)
      element.style.setProperty("--app-measured-back", `${back?.offsetHeight ?? 0}px`)
      element.style.setProperty("--app-measured-sidebar-controls", `${sidebarControls?.offsetHeight ?? 0}px`)
    }
    measure()
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure)
    observer?.observe(element)
    if (top) observer?.observe(top)
    if (bottom) observer?.observe(bottom)
    if (back) observer?.observe(back)
    if (sidebarControls) observer?.observe(sidebarControls)
    return () => observer?.disconnect()
  })
}
