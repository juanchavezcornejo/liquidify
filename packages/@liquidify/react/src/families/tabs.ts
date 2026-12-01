import { createElement } from "react"
import type { TabsProps, TabsRoot } from "../components/tabs/tabs"
import { encodeFamilyChildren } from "../shared/family-children"
import { TabsItem } from "../shared/tabs-items"
import { TabsClientRoot } from "./client/tabs"

const members = { Item: TabsItem }

/** Server-safe Tabs facade. Stateful implementations retain their client boundaries. */
export const Tabs = /* @__PURE__ */ Object.assign(
  function Tabs(props: TabsProps): ReturnType<typeof TabsRoot> {
    return createElement(
      TabsClientRoot,
      {
        ...props,
        __lqChildren: encodeFamilyChildren(props.children, members),
      },
      undefined,
    )
  },
  {
    displayName: "Tabs",
    Item: TabsItem,
  },
)
