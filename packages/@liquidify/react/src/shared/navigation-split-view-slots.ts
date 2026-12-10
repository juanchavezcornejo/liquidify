import type { ComponentPropsWithRef, ReactNode } from "react"
import type { BarLayoutSlots } from "../components/bar-layout/bar-layout"
import type { ExclusiveState } from "./exclusive-state"
import type { AdaptiveBarOptionsBase, NavigationSplitViewController } from "./use-navigation-split-view"

interface NavigationSplitViewBarOptionsBase
  extends Omit<BarLayoutSlots, "start" | "center" | "end" | "sidebar">,
    AdaptiveBarOptionsBase {
  /** Leading bar slot. @defaultValue undefined */
  readonly start?: NavigationSplitViewSlot
  /** Center bar slot. @defaultValue undefined */
  readonly center?: NavigationSplitViewSlot
  /** Trailing bar slot. @defaultValue undefined */
  readonly end?: NavigationSplitViewSlot
  /** Custom sidebar content. @defaultValue undefined */
  readonly sidebar?: NavigationSplitViewSlot
  /** Native bar header attributes. @defaultValue undefined */
  readonly props?: ComponentPropsWithRef<"header">
}

/** Configure a top or bottom bar. Use state to control it or defaultState to seed it. */
export type NavigationSplitViewBarOptions = ExclusiveState<NavigationSplitViewBarOptionsBase, "state", "defaultState">

/** Pass rendered content or a callback that receives the active split-view controller. */
export type NavigationSplitViewSlot = ReactNode | ((controller: NavigationSplitViewController) => ReactNode)

/** Attributes forwarded to the sidebar landmark, including its native ref. */
export type NavigationSplitViewSidebarProps = ComponentPropsWithRef<"aside">
/** Attributes forwarded to the sidebar content container, including its native ref. */
export type NavigationSplitViewSidebarContentProps = ComponentPropsWithRef<"div">
/** Attributes forwarded to the main detail landmark, including its native ref. */
export type NavigationSplitViewContentProps = ComponentPropsWithRef<"main">

/** Accessible action names for the built-in sidebar toggle. */
export interface NavigationSplitViewToggleLabels {
  /** Names the action that opens the sidebar. */
  readonly show: string
  /** Names the action that hides the sidebar. */
  readonly hide: string
}

/** Content of the compact navigation control. */
export interface NavigationSplitViewCompactNavigation {
  /** Visible text in the minimized control. */
  readonly label: string
  /** Optional graphic beside the label. */
  readonly icon?: ReactNode
  /** Accessible name of the action that restores navigation. */
  readonly expandLabel: string
}
