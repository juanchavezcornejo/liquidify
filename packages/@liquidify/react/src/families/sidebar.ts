import { createElement } from "react"
import type { SidebarRoot } from "../components/sidebar/sidebar"
import {
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  type SidebarProps,
  SidebarSection,
} from "../components/sidebar/sidebar"
import { encodeFamilyChildren } from "../shared/family-children"
import { SidebarClientRoot } from "./client/sidebar"

const members = {
  Header: SidebarHeader,
  Footer: SidebarFooter,
  Section: SidebarSection,
  Group: SidebarGroup,
  Item: SidebarItem,
}

/** Server-safe Sidebar facade. Stateful implementations retain their client boundaries. */
export const Sidebar = /* @__PURE__ */ Object.assign(
  function Sidebar(props: SidebarProps): ReturnType<typeof SidebarRoot> {
    return createElement(
      SidebarClientRoot,
      {
        ...props,
        __lqChildren: encodeFamilyChildren(props.children, members),
      },
      undefined,
    )
  },
  {
    displayName: "Sidebar",
    Header: SidebarHeader,
    Footer: SidebarFooter,
    Section: SidebarSection,
    Group: SidebarGroup,
    Item: SidebarItem,
  },
)
