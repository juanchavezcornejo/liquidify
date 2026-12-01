import { createElement } from "react"
import type { SegmentedControlProps, SegmentedControlRoot } from "../components/segmented-control/segmented-control"
import { encodeFamilyChildren } from "../shared/family-children"
import { SegmentedControlItem } from "../shared/segmented-control-items"
import { SegmentedControlClientRoot } from "./client/segmented-control"

const members = { Item: SegmentedControlItem }

/** Server-safe SegmentedControl facade. Stateful implementations retain their client boundaries. */
export const SegmentedControl = /* @__PURE__ */ Object.assign(
  function SegmentedControl(props: SegmentedControlProps): ReturnType<typeof SegmentedControlRoot> {
    return createElement(
      SegmentedControlClientRoot,
      {
        ...props,
        __lqChildren: encodeFamilyChildren(props.children, members),
      },
      undefined,
    )
  },
  {
    displayName: "SegmentedControl",
    Item: SegmentedControlItem,
  },
)
