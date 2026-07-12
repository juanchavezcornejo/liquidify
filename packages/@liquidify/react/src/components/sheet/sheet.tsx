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
 * (`.presentationDetents`) choose the resting heights (drag the top handle to
 * snap between them, or past the smallest to dismiss),
 * {@link SheetProps.dragIndicator | dragIndicator}
 * (`.presentationDragIndicator`) shows/hides the grabber, and
 * {@link SheetProps.cornerRadius | cornerRadius} (`.presentationCornerRadius`,
 * token-scale to stay ADR-0003 clean) sets the top corner radius. The open
 * state is a *presentation* triad (`open`/`defaultOpen`/`onOpenChange`,
 * ADR-0015) resolved by the shared `useControllableState` machine (§6.1) and
 * forwarded to Overlay; it is not a value-bearing control. The base is
 * tint-free (P0.B6) — a sheet has no accent to adopt — and the inherited `ref`
 * targets the component's semantic root: the glass dialog card (the node
 * carrying `role="dialog"`), attached while the sheet is mounted and `null`
 * while closed. The card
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
import {
  type AriaAttributes,
  type ReactElement,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useRef,
  useState,
} from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { useMergedRefs } from "../../shared/merge-refs"
import { Overlay } from "../../shared/overlay"
import { useControllableState } from "../../shared/use-controllable-state"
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
  large: 100,
  full: 100,
}

/** Clamp `n` to the inclusive `[lo, hi]` range. */
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))

/** Resolve a detent to its viewport-height percentage (fraction clamped to 0–100). */
const detentVh = (detent: SheetDetent): number =>
  typeof detent === "object" ? clamp(detent.fraction * 100, 0, 100) : DETENT_VH[detent]

/** Props for {@link Sheet}. */
export interface SheetProps extends PresentationalProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The sheet content — rendered inside the glass card. */
  readonly children?: ReactNode

  /**
   * Available resting heights (SwiftUI `.presentationDetents`). The sheet opens
   * at the FIRST detent; dragging the top handle snaps between detents, and
   * dragging past the smallest one dismisses the sheet.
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
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: SheetProps): ReactElement => {
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Sheet",
    propName: "open",
  })

  // Detents normalised (empty → the large default) and the current resting
  // detent index. The sheet presents at the FIRST detent, mirroring SwiftUI.
  const stops = (detents.length > 0 ? detents : (["large"] as const)).map(detentVh)
  const [activeIndex, setActiveIndex] = useState(0)
  const restingVh = stops[activeIndex] ?? DETENT_VH.large

  // The live card node, for imperative height writes during a drag. Height lives
  // in `--lq-sheet-height` (a `dvh` percentage) — written imperatively so a
  // runtime length never enters a JSX `style` literal (ADR-0003 carve-out, the
  // same one GlassPrimitive's own vars use).
  const cardRef = useRef<HTMLElement | null>(null)

  // When a drag-to-dismiss releases, freeze the drag-release height here so the
  // Overlay exit slide continues from that height instead of the card snapping
  // back to the full detent on the exit remount (the "goes back then closes"
  // jump). Cleared on the next open.
  const dismissVh = useRef<number | null>(null)
  const prevOpen = useRef(resolvedOpen)
  if (resolvedOpen && !prevOpen.current) {
    dismissVh.current = null
    // Re-present at the FIRST detent. The reset lives on the OPEN edge — never
    // on close — so an exit after a drag-snap to a later detent keeps the
    // pre-close height for the whole exit animation instead of snapping back
    // to the first detent's height mid-exit (audit §6.4, state leg). The
    // render-phase adjustment re-renders before commit, so the card never
    // paints at the stale detent.
    if (activeIndex !== 0) setActiveIndex(0)
  }
  prevOpen.current = resolvedOpen

  const setCard = useCallback(
    (el: HTMLElement | null): void => {
      cardRef.current = el
      // Height on every attach (incl. the exit remount): the frozen drag-dismiss
      // height if closing mid-drag, else the resting detent. A drag never triggers
      // a re-render mid-gesture, so this never clobbers an in-flight drag height.
      if (el !== null) el.style.setProperty("--lq-sheet-height", `${dismissVh.current ?? restingVh}dvh`)
    },
    [restingVh],
  )

  // The consumer's inherited `ref` observes the same node — the glass dialog
  // card, the component's documented semantic root (P0.B6).
  const cardRefs = useMergedRefs<HTMLElement>(setCard, ref)

  // Pointer drag anywhere on the sheet body resizes it. The move/up listeners
  // live on `window` (not the sheet) so the drag keeps tracking when the pointer
  // leaves the card — no pointer capture needed. The height tracks the pointer
  // 1:1; on release it snaps to the nearest detent, or dismisses when dragged
  // past halfway toward zero (the `0` dismiss stop `nearest` seeds).
  const onSheetPointerDown = (event: ReactPointerEvent<HTMLElement>): void => {
    const card = cardRef.current
    if (card === null) return
    const startY = event.clientY
    const startVh = restingVh
    card.setAttribute("data-dragging", "") // suppress the block-size snap transition

    const heightAt = (clientY: number): number =>
      clamp(startVh - ((clientY - startY) / window.innerHeight) * 100, 0, 100)

    const onMove = (moveEvent: PointerEvent): void => {
      card.style.setProperty("--lq-sheet-height", `${heightAt(moveEvent.clientY)}dvh`)
    }
    const onUp = (upEvent: PointerEvent): void => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      card.removeAttribute("data-dragging")

      const current = heightAt(upEvent.clientY)
      let nearest = 0 // the dismiss stop, below the smallest detent
      for (const stop of stops) {
        if (Math.abs(stop - current) < Math.abs(nearest - current)) nearest = stop
      }
      if (nearest === 0) {
        dismissVh.current = current // freeze so the exit slide continues from here
        setOpen(false)
        return
      }
      card.style.setProperty("--lq-sheet-height", `${nearest}dvh`) // animate the snap
      const index = stops.indexOf(nearest)
      if (index !== activeIndex) setActiveIndex(index)
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
  }

  return (
    <Overlay open={resolvedOpen} onOpenChange={setOpen} dismissible={dismissible} className="lq-overlay-sheet">
      <GlassPrimitive
        ref={cardRefs}
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-sheet", className].filter(Boolean).join(" ")}
        data-corner={cornerRadius}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        tabIndex={-1}
        onPointerDown={onSheetPointerDown}
      >
        {/* Drag indicator ("grabber") — decorative only (the whole sheet body is
            the drag target). Not rendered when dragIndicator="hidden". */}
        {dragIndicator === "visible" ? (
          <div className="lq-sheet-handle" aria-hidden="true">
            <span className="lq-sheet-grabber" />
          </div>
        ) : null}
        <div className="lq-sheet-content">{children}</div>
      </GlassPrimitive>
    </Overlay>
  )
}
