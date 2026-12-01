"use client"

import { createElement } from "react"
import { type SegmentedControlProps, SegmentedControlRoot } from "../../components/segmented-control/segmented-control"
import { decodeFamilyChildren, type FamilyChildren } from "../../shared/family-children"
import { SegmentedControlItem } from "../../shared/segmented-control-items"

const members = { Item: SegmentedControlItem }
export function SegmentedControlClientRoot({
  __lqChildren,
  ...props
}: SegmentedControlProps & { __lqChildren: FamilyChildren }) {
  return createElement(SegmentedControlRoot, props, decodeFamilyChildren(__lqChildren, members))
}
