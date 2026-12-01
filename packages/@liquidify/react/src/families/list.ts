import { createElement } from "react"
import type { ListRoot } from "../components/list/list"
import { Item, type ListProps, Section } from "../components/list/list"
import { encodeFamilyChildren } from "../shared/family-children"
import { ListClientRoot } from "./client/list"

const members = { Section: Section, Item: Item }

/** Server-safe List facade. Stateful implementations retain their client boundaries. */
export const List = /* @__PURE__ */ Object.assign(
  function List(props: ListProps): ReturnType<typeof ListRoot> {
    return createElement(
      ListClientRoot,
      {
        ...props,
        __lqChildren: encodeFamilyChildren(props.children, members),
      },
      undefined,
    )
  },
  {
    displayName: "List",
    Section: Section,
    Item: Item,
  },
)
