import { createElement } from "react"
import { type AppBarProps, AppBarRoot } from "../components/app-bar/app-bar"
import { ExpandableBarRegion } from "../components/expandable-bar-region/expandable-bar-region"
import { MinimizableBarRegion } from "../components/minimizable-bar-region/minimizable-bar-region"

/** Server-safe AppBar facade. Stateful implementations retain their client boundaries. */
export const AppBar = /* @__PURE__ */ Object.assign(
  function AppBar(props: AppBarProps): ReturnType<typeof AppBarRoot> {
    return createElement(AppBarRoot, props)
  },
  {
    displayName: "AppBar",
    MinimizableRegion: MinimizableBarRegion,
    ExpandableRegion: ExpandableBarRegion,
  },
)
