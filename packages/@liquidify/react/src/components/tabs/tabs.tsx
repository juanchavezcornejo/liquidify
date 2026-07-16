"use client"

/**
 * Tabs — the floating glass tab bar of the `\@liquidify/react` package.
 *
 * SKELETON — TDD red phase (LQ-719). This file exists only to give
 * `tabs.test.tsx` / `tabs.e2e.spec.ts` a real module to import against; it
 * intentionally renders an empty, non-functional shell with none of the
 * anatomy, state machine, or motion described in `spec.md`. The failing spec
 * suite drives the real implementation in the next phase (`/implement`).
 *
 * The web analogue of SwiftUI `TabView { … }` with per-tab
 * `.tabItem { Label(_, systemImage:) }` and `.badge(_:)` (spec `## Anatomy`).
 *
 * @remarks
 * Spec: LQ-719. Names/shape resolved iOS-faithful-first by the orchestrator —
 * see `spec.md` header note (Q1/Q2/Q7).
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, ReactNode } from "react"
import type { TintableControlProps } from "../../liquid-component-props"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/**
 * One tab in the {@link Tabs} value-select + content model.
 *
 * `value` is the stable identity (spec audit §16.6); `label`/`icon`/`badge`
 * feed the tab button; `content` is the panel Tabs mounts when this tab is
 * selected.
 */
export interface TabItem {
  /** Stable key — the controlled value committed when this tab is selected. */
  readonly value: string
  /** Visible tab label, routed through `Text` (`variant="caption"`). */
  readonly label: ReactNode
  /** Optional leading icon (the SwiftUI `systemImage:` analogue). */
  readonly icon?: ReactNode
  /** Optional badge value — a red notification capsule (`.badge(_:)` analogue). */
  readonly badge?: number | string
  /** When `true`, this tab is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /** The panel content Tabs mounts when this tab is selected. */
  readonly content: ReactNode
}

/**
 * Props for the {@link Tabs} component.
 *
 * Extends {@link TintableControlProps} narrowed to `HTMLDivElement` (the
 * outer wrapper root, charter §4) — Tabs is tintable (the selected chip/label
 * accent) but NOT sizable (spec `## Sizes`: no `size` prop, no `TabsSize`
 * type). It adds the value-bearing string controlled triad (ADR-0015), the
 * `items` collection model (children role: none, charter §8), whole-control
 * `disabled`, and `orientation` (horizontal only in v1).
 */
export interface TabsProps extends TintableControlProps<HTMLDivElement> {
  /** The tabs, rendered in order. At least one item is required. */
  readonly items: readonly TabItem[]

  /**
   * Controlled selected-tab key. Passing this switches Tabs to controlled
   * mode: the rendered selection always reflects this value and the consumer
   * owns it via {@link TabsProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selection (ignored once
   * {@link TabsProps.value} is supplied).
   *
   * @defaultValue `items[0].value`
   */
  readonly defaultValue?: string

  /**
   * Fires with the newly selected tab's `value` on activation. A same-value
   * activation is dropped (no-op policy, ADR-0015).
   */
  readonly onChange?: (value: string) => void

  /**
   * When `true`, the whole control is dimmed, removed from the tab order, and
   * all interaction is suppressed.
   */
  readonly disabled?: boolean

  /**
   * Layout axis of the tab bar. Only `"horizontal"` is implemented in v1
   * (spec `## Out of scope`); the root still stamps `data-orientation`.
   *
   * @defaultValue `"horizontal"`
   */
  readonly orientation?: "horizontal" | "vertical"

  /** Accessible name for the `role="tablist"` bar — required (no default text). */
  readonly "aria-label"?: string

  /** Accessible name reference for the `role="tablist"` bar. */
  readonly "aria-labelledby"?: string
}

/**
 * Tabs — the glass floating tab bar of `\@liquidify/react`.
 *
 * SKELETON (LQ-719 TDD red phase): renders only the outer wrapper `<div>`
 * with none of the tablist / chip / tabpanel anatomy yet. See the file
 * banner remark.
 *
 * @param props - See {@link TabsProps}.
 */
export const Tabs = ({
  className,
  ref,
  tint,
  disabled = false,
  orientation = "horizontal",
}: TabsProps): ReactElement => {
  // Obligatory glass engine seam (ADR-0012, D3) — the real implementation
  // renders the floating bar's `regular` surface + the chip's `clear`
  // surface through this seam; the skeleton merely proves the component
  // participates in the engine lifecycle.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "regular", perf: "high" })

  return (
    <div
      {...glassAttrs}
      ref={ref}
      data-orientation={orientation}
      data-disabled={disabled || undefined}
      data-tint={tint ?? "accent"}
      className={["lq-tabs", glassClassName].filter(Boolean).join(" ")}
    />
  )
}
