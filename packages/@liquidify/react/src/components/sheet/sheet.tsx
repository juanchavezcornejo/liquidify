"use client"

/**
 * Sheet — the modal sheet of the `@liquidify/react` package (LQ-721).
 *
 * The web analogue of SwiftUI `.sheet(isPresented:content:)`: a Liquid Glass
 * surface presented over the current context that the consumer fills with
 * arbitrary content. It composes the shared {@link Overlay} scaffold (scrim,
 * focus trap, dismissal) with a bare {@link GlassPrimitive} card pinned to the
 * bottom edge — full viewport width — that slides up from below on present.
 *
 * @remarks
 * The presentation surface mirrors SwiftUI's sheet modifiers: {@link SheetProps.detents | detents}
 * (`.presentationDetents`) choose the resting height, {@link SheetProps.dragIndicator | dragIndicator}
 * (`.presentationDragIndicator`) shows/hides the grabber, and
 * {@link SheetProps.cornerRadius | cornerRadius} (`.presentationCornerRadius`,
 * token-scale to stay ADR-0003 clean) sets the top corner radius. The open
 * state is a *presentation* triad (`open`/`defaultOpen`/`onOpenChange`,
 * ADR-0015) forwarded to Overlay; it is not a value-bearing control. The card
 * is the glass element (glass on the moving surface only, ADR-0012/D3); Overlay
 * owns the scrim, which is never glass. Motion + geometry resolve through
 * `var(--lq-*)` tokens in `styles.css` (ADR-0003); the active detent height is
 * written to the `--lq-sheet-height` custom property imperatively (the same
 * carve-out the engine uses), never a JSX `style` literal.
 *
 * @example
 * ```tsx
 * <Sheet open={open} onOpenChange={setOpen} detents={["medium", "large"]}>
 *   <p>Sheet content</p>
 * </Sheet>
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import { type AriaAttributes, type ReactElement, type ReactNode, useCallback, useState } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { Overlay } from "../../shared/overlay"
import "../../styles.css"

export type { PresentationalProps } from "../../liquid-component-props"

/**
 * A resting height for a {@link Sheet} — the web analogue of SwiftUI
 * `PresentationDetent`. Named stops (`medium` ≈ half height, `large` ≈ nearly
 * full, `full` = the whole viewport) or a `{ fraction }` of the viewport height
 * (`.fraction(_:)`, `0`–`1`).
 */
export type SheetDetent = "medium" | "large" | "full" | { readonly fraction: number }

/** Whether the sheet shows its drag indicator (grabber) — SwiftUI `.presentationDragIndicator`. */
export type SheetDragIndicator = "visible" | "hidden"

/**
 * Top corner radius of the sheet card — SwiftUI `.presentationCornerRadius`, as
 * a `--lq-radius-*` token key (freeform lengths would break ADR-0003).
 */
export type SheetCornerRadius = "10" | "14" | "22"

/** Named-detent → viewport-height percentage. `large` leaves a small top inset. */
const DETENT_VH: Record<"medium" | "large" | "full", number> = {
  medium: 50,
  large: 92,
  full: 100,
}

/** Resolve a detent to its viewport-height percentage (fraction clamped to 0–100). */
const detentVh = (detent: SheetDetent): number =>
  typeof detent === "object" ? Math.min(100, Math.max(0, detent.fraction * 100)) : DETENT_VH[detent]

/** Props for {@link Sheet}. */
export interface SheetProps extends PresentationalProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The sheet content — rendered inside the glass card. */
  readonly children?: ReactNode

  /**
   * Available resting heights (SwiftUI `.presentationDetents`). The sheet opens
   * at the FIRST detent (SwiftUI-faithful). Heights are static in this build —
   * there is no interactive drag-to-resize yet.
   * @defaultValue `["large"]`
   */
  readonly detents?: readonly SheetDetent[]

  /**
   * Whether the drag indicator (grabber) is shown — SwiftUI `.presentationDragIndicator`.
   * @defaultValue `"visible"`
   */
  readonly dragIndicator?: SheetDragIndicator

  /**
   * Top corner radius of the card, as a `--lq-radius-*` token key — SwiftUI `.presentationCornerRadius`.
   * @defaultValue `"22"`
   */
  readonly cornerRadius?: SheetCornerRadius

  /** Controlled open state. Passing it switches Sheet to controlled mode. */
  readonly open?: boolean

  /** Uncontrolled seed for the open state (default `false`). */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every close path (Escape, scrim). */
  readonly onOpenChange?: (open: boolean) => void

  /** Whether Escape / a scrim tap dismiss the sheet (forwarded to Overlay). Defaults to `true`. */
  readonly dismissible?: boolean
}

/**
 * The modal sheet. See {@link SheetProps}.
 */
export const Sheet = ({
  children,
  detents = ["large"],
  dragIndicator = "visible",
  cornerRadius = "22",
  open,
  defaultOpen = false,
  onOpenChange,
  dismissible,
  material,
  perf,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: SheetProps): ReactElement => {
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const resolvedOpen = isControlled ? open : internalOpen

  const setOpen = useCallback(
    (next: boolean): void => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  // Resting height = the first detent (SwiftUI presents at the first detent).
  const activeVh = detentVh(detents[0] ?? "large")

  // Write the resolved height to the card's `--lq-sheet-height` custom property
  // imperatively — a runtime `dvh` length can't live in a JSX `style` literal
  // under ADR-0003, but the engine's inline-custom-property carve-out covers a
  // `.style.setProperty` on the surface (same as GlassPrimitive's own vars).
  const setCardHeight = useCallback(
    (el: HTMLElement | null): void => {
      el?.style.setProperty("--lq-sheet-height", `${activeVh}dvh`)
    },
    [activeVh],
  )

  return (
    <Overlay open={resolvedOpen} onOpenChange={setOpen} dismissible={dismissible} className="lq-overlay-sheet">
      <GlassPrimitive
        ref={setCardHeight}
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-sheet", className].filter(Boolean).join(" ")}
        data-corner={cornerRadius}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        tabIndex={-1}
      >
        {/* Drag indicator (the iOS "grabber") — decorative; hidden when dragIndicator="hidden". */}
        {dragIndicator === "visible" ? <div className="lq-sheet-grabber" aria-hidden="true" /> : null}
        {children}
      </GlassPrimitive>
    </Overlay>
  )
}
