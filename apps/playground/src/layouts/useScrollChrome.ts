/** Legacy story callback aliases; the library controller owns scroll policy. */
export type {
  AdaptiveBarState as ScrollChromeState,
  AdaptiveLayoutReason as ScrollChromeReason,
} from "@liquidify/react"

import type { AdaptiveBarState, AdaptiveStateChange } from "@liquidify/react"
export type ScrollChromeChange = AdaptiveStateChange<AdaptiveBarState>
