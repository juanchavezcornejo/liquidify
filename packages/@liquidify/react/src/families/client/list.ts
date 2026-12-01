"use client"

import { createElement } from "react"
import { Item, type ListProps, ListRoot, Section } from "../../components/list/list"
import { decodeFamilyChildren, type FamilyChildren } from "../../shared/family-children"

const members = { Section: Section, Item: Item }
export function ListClientRoot({ __lqChildren, ...props }: ListProps & { __lqChildren: FamilyChildren }) {
  return createElement(ListRoot, props, decodeFamilyChildren(__lqChildren, members))
}
