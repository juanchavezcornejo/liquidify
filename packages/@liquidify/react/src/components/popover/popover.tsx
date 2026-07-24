"use client"

/**
 * Popover — the anchored, caret-bearing free-form disclosure of the
 * `@liquidify/react` package (LQ-726).
 *
 * The web analogue of SwiftUI
 * `.popover(isPresented:attachmentAnchor:arrowEdge:content:)`: a floating glass
 * bubble anchored to its trigger, **with a caret nub** pointing at the anchor
 * (contrast {@link ActionSheet}, which shares the primitive but hides its
 * caret). It composes the shared {@link Popup} primitive (portal, anchoring,
 * dismissal, ARIA) with the caret ENABLED and a `role="dialog"` panel carrying
 * arbitrary free-form `children` — contrast ActionSheet's role-coded `actions[]`
 * `role="menu"` rows.
 *
 * Popover is a **non-modal** disclosure: no scrim, no focus trap. It dismisses
 * on an outside pointer-down, `Escape` (focus restored to the trigger), or
 * focus leaving the panel (Popup's `closeOnFocusOut`, the APG keyboard
 * dismissal path) — the page beneath stays live throughout.
 *
 * @remarks
 * Spec: LQ-726. `PopoverProps extends PresentationalProps<HTMLDivElement>`
 * (ADR-0023, charter §4) — Popover is a presentational surface, so the consumer
 * may choose the panel's glass `material`, and the inherited `ref` is narrowed
 * to the concrete `Ref<HTMLDivElement>` (the `role="dialog"` glass `<div>`),
 * attached while the panel is mounted (open) and `null` while closed (P0.B6).
 * There is no `tint` and no `size` axis (P0.B6): the visual contract is the
 * bubble surface, appearance-inverting per scheme, with no accent.
 *
 * The panel's surface is Popup's `GlassPrimitive` (glass is obligatory,
 * ADR-0012/D3, defaulting to `frosted` to match Alert / ActionSheet); Popover
 * styles its content only and never mounts the engine itself. The caret carries
 * no glass — it is a solid nub tinted to the bubble surface colour.
 *
 * The open state is a *presentation* triad (`open` / `defaultOpen` /
 * `onOpenChange`, ADR-0015), owned by the shared `useControllableState` machine
 * (§6.1) and forwarded to Popup as controlled — the same-value no-op policy and
 * the dev mode-switch warning (naming `Popover.open`) come for free; it is NOT a
 * value-bearing axis.
 *
 * @example
 * ```tsx
 * <Popover trigger={<Button>Details</Button>}>
 *   <Text>Free-form popover content.</Text>
 * </Popover>
 * ```
 */
import type { ReactElement, ReactNode } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { Popup, type PopupPlacement } from "../../shared/popup"
import { useControllableState } from "../../shared/use-controllable-state"

export type { PresentationalProps } from "../../liquid-component-props"

/** Public alias of the internal Popup placement (mirrors `ActionSheetPlacement`). */
export type PopoverPlacement = PopupPlacement

/** Cross-axis alignment of the bubble against the trigger. */
export type PopoverAlign = "start" | "center" | "end"

/** Props for {@link Popover}. */
export interface PopoverProps extends PresentationalProps<HTMLDivElement> {
  /** The element that opens the popover — merged onto `Popup.Trigger` via `asChild`. */
  readonly trigger: ReactNode

  /** Free-form body of the bubble. */
  readonly children: ReactNode

  /** Which side of the trigger the bubble sits on (the caret follows). Defaults to `"bottom"`. */
  readonly placement?: PopoverPlacement

  /** Cross-axis alignment of the bubble. Defaults to `"center"`. */
  readonly align?: PopoverAlign

  /** Controlled open state. Passing it switches Popover to controlled mode. */
  readonly open?: boolean

  /** Uncontrolled seed for the open state (default `false`). */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every open/close path (Escape, outside tap, focus-loss). */
  readonly onOpenChange?: (open: boolean) => void

  /** Accessible name of the panel (default `"Popover"`). */
  readonly "aria-label"?: string

  /** Id of the element labelling the panel. */
  readonly "aria-labelledby"?: string
}

/**
 * The anchored, caret-bearing free-form disclosure. See {@link PopoverProps}.
 */
export const Popover = ({
  trigger,
  children,
  placement = "bottom",
  align = "center",
  open,
  defaultOpen = false,
  onOpenChange,
  material,
  perf,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PopoverProps): ReactElement => {
  // The open-state presentation triad, owned by the shared controllable-state
  // machine (§6.1) rather than a hand-rolled copy: mode resolves from `open`,
  // the same-value no-op policy and the dev mode-switch warning (naming
  // `Popover.open`) come for free, and the resolved value is forwarded to Popup
  // as controlled.
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Popover",
    propName: "open",
  })

  // Default the panel's accessible name to "Popover" — but only when the
  // consumer supplies neither an explicit `aria-label` nor an `aria-labelledby`
  // (a visible labelling element wins; a default label would be redundant).
  const resolvedAriaLabel = ariaLabelledby !== undefined ? ariaLabel : (ariaLabel ?? "Popover")

  return (
    <Popup open={resolvedOpen} onOpenChange={setOpen} placement={placement} align={align} hasPopup="dialog">
      <Popup.Trigger asChild>{trigger}</Popup.Trigger>
      <Popup.Content
        ref={ref}
        role="dialog"
        caret
        closeOnFocusOut
        focusOnOpen
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-popover", className].filter(Boolean).join(" ")}
        aria-label={resolvedAriaLabel}
        aria-labelledby={ariaLabelledby}
      >
        {children}
      </Popup.Content>
    </Popup>
  )
}
