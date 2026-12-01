"use client"

import { createElement } from "react"
import {
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  type SidebarProps,
  SidebarRoot,
  SidebarSection,
} from "../../components/sidebar/sidebar"
import { decodeFamilyChildren, type FamilyChildren } from "../../shared/family-children"

const members = {
  Header: SidebarHeader,
  Footer: SidebarFooter,
  Section: SidebarSection,
  Group: SidebarGroup,
  Item: SidebarItem,
}
export function SidebarClientRoot({ __lqChildren, ...props }: SidebarProps & { __lqChildren: FamilyChildren }) {
  return createElement(SidebarRoot, props, decodeFamilyChildren(__lqChildren, members))
}
