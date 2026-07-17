"use client"

/**
 * Popover — the anchored, caret-bearing free-form disclosure of the
 * `@liquidify/react` package (LQ-726).
 *
 * SKELETON (phase-5 red step): composes the shared `Popup` primitive enough
 * to satisfy the glass-engine + inherited-prop-consumption gates
 * (`glass_required`, `public_prop_consumption`), but the open-state
 * presentation triad (`open` / `defaultOpen` / `onOpenChange`, ADR-0015),
 * the caret nub, the non-modal focus-loss dismissal, and the default
 * `"Popover"` accessible name are all UNWIRED — Popup runs its own internal
 * uncontrolled state instead of the one this component's props describe. The
 * real behaviour lands in the following implementation commit per TDD
 * ordering (`tdd_ordering`). See `spec.md` for the full contract this will
 * satisfy.
 *
 * @remarks
 * Spec: LQ-726. `PopoverProps extends PresentationalProps<HTMLDivElement>`
 * (ADR-0023) — no `tint`, no `size`; the inherited `ref` targets the
 * portalled `role="dialog"` glass panel, attached while mounted and `null`
 * while closed. The panel's surface is Popup's `GlassPrimitive` (glass is
 * obligatory, ADR-0012/D3); Popover never mounts the engine itself.
 */
import type { ReactElement, ReactNode } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { Popup, type PopupPlacement } from "../../shared/popup"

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

  /** Fires with the next open state on every open/close path. */
  readonly onOpenChange?: (open: boolean) => void

  /** Accessible name of the panel (default `"Popover"`). */
  readonly "aria-label"?: string

  /** Id of the element labelling the panel. */
  readonly "aria-labelledby"?: string
}

/**
 * The anchored, caret-bearing free-form disclosure. SKELETON — see the file
 * TSDoc: the open-state triad, caret, and default label are not yet wired.
 * See {@link PopoverProps}.
 */
export const Popover = ({
  trigger,
  children,
  placement = "bottom",
  align = "center",
  material,
  perf,
  className,
  ref,
}: PopoverProps): ReactElement => {
  return (
    <Popup placement={placement} align={align} hasPopup="dialog">
      <Popup.Trigger asChild>{trigger}</Popup.Trigger>
      <Popup.Content
        ref={ref}
        role="dialog"
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-popover", className].filter(Boolean).join(" ")}
      >
        {children}
      </Popup.Content>
    </Popup>
  )
}
