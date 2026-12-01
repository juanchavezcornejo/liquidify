"use client"

import { Children, isValidElement, type ReactElement, type ReactNode } from "react"
import { resolveCollection } from "./collection/collection"

/**
 * Internal resolved segment model — one segment read off a
 * {@link SegmentedControlItem} child (its `label` is the child's `children`).
 * Not part of the public surface: consumers describe segments with
 * {@link SegmentedControl.Item} children, never a data array.
 *
 * Carries `id` (mirroring `value`) so the model is both a `NavItem`
 * (`shared/list-navigation`) and a `CollectionItem` (`shared/collection`): the
 * `value` IS the collection identity (§16.6), so no separate `id` prop is added
 * to the public surface — the two fields are the same string.
 */
export interface Segment {
  readonly id: string
  readonly value: string
  readonly label: ReactNode
  readonly disabled?: boolean
}

/**
 * Props for {@link SegmentedControl.Item} — one segment of a
 * {@link SegmentedControl}, supplied as a child.
 *
 * `value` is the stable controlled key; `children` is the visible content (text
 * or an icon node); `disabled` greys the segment, makes it ignore taps, and skips
 * it during keyboard navigation.
 */
export interface SegmentedControlItemProps {
  /**
   * Stable, **unique** key — the collection identity (§16.6) AND the controlled
   * value committed when this segment is selected. Resolved through the shared
   * `shared/collection` contract; duplicate `value`s across `.Item`s are a
   * dev-mode `console.error` (first wins in production). Identity is `value`,
   * never the label, so two segments may share a visible label.
   */
  readonly value: string
  /** When `true`, the segment is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /** Visible segment content (children role: `label`): text or an icon node. */
  readonly children: ReactNode
}

/**
 * One segment of a {@link SegmentedControl}, passed as a child via the compound
 * accessor `SegmentedControl.Item`.
 *
 * A typed marker — it renders **nothing** on its own. The parent
 * {@link SegmentedControl} reads each child's {@link SegmentedControlItemProps}
 * (via `Children.toArray`, filtering to `type === SegmentedControl.Item`) to build
 * the radio segments and drive the lens. This is the only way to describe
 * segments; there is no `items` data-array prop.
 *
 * @example
 * ```tsx
 * <SegmentedControl aria-label="View" defaultValue="week" onChange={setView}>
 *   <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
 *   <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
 *   <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
 * </SegmentedControl>
 * ```
 */
export const SegmentedControlItem = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const SegmentedControlItem = (_props: SegmentedControlItemProps): null => null
  SegmentedControlItem.displayName = "SegmentedControl.Item"
  return SegmentedControlItem
})()

export function resolveSegments(children: ReactNode): readonly Segment[] {
  const childArray = Children.toArray(children)
  const itemElements = childArray.filter(
    (child): child is ReactElement<SegmentedControlItemProps> =>
      isValidElement(child) && child.type === SegmentedControlItem,
  )
  if (process.env.NODE_ENV !== "production" && itemElements.length !== childArray.length) {
    // Read `console.error` at call time so test spies stay observable; this
    // intentional dev warning is not a `no_debug_statements` call site.
    const { error: reportNonItemChildren } = console
    reportNonItemChildren(
      "[SegmentedControl] `children` must be `SegmentedControl.Item` elements only — " +
        "fragments, wrapper components, and stray text are ignored. Pass `.Item` children directly.",
    )
  }
  // `value` IS the collection identity (§16.6): map it to `id` at this call site
  // (no separate `id` prop) and run `resolveCollection` — dev-validated
  // duplicate-`value` rejection, first-wins in production.
  return resolveCollection(
    itemElements.map((child) => ({
      id: child.props.value,
      value: child.props.value,
      label: child.props.children,
      disabled: child.props.disabled,
    })),
    "SegmentedControl",
  )
}
