import type { ReactNode } from "react"
import type { LayoutSlot } from "../components/bar-layout/bar-layout"
import type { AdaptiveLayoutController } from "./use-navigation-split-view"

export function resolveLayoutSlot(slot: LayoutSlot, layout: AdaptiveLayoutController | null = null): ReactNode {
  return typeof slot === "function" ? slot(layout) : slot
}
