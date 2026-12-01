"use client"

import { createElement } from "react"
import { type TabsProps, TabsRoot } from "../../components/tabs/tabs"
import { decodeFamilyChildren, type FamilyChildren } from "../../shared/family-children"
import { TabsItem } from "../../shared/tabs-items"

const members = { Item: TabsItem }
export function TabsClientRoot({ __lqChildren, ...props }: TabsProps & { __lqChildren: FamilyChildren }) {
  return createElement(TabsRoot, props, decodeFamilyChildren(__lqChildren, members))
}
