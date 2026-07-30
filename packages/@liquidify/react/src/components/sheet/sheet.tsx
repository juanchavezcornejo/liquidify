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
 * targets the component's semantic root: the glass dialog card (the
 * `role="dialog"` GlassPrimitive `<div>`), narrowed to `Ref<HTMLDivElement>`
 * (charter §4) and attached while the sheet is mounted, `null` while closed.
 * The `children` slot carries the charter §8 role **content**.
 *
 * The resize gesture is owned by a dedicated top pan region — the
 * `.lq-sheet-handle` strip, always rendered — NOT the whole card, so inputs,
 * buttons, and scrollable content in the body work without triggering a resize.
 * Dragging past the smallest detent dismisses only when `dismissible !== false`
 * (parity with Escape / scrim). The drag runs under pointer capture and its
 * `window` listeners are torn down on `pointerup` / `pointercancel` /
 * `lostpointercapture` / window `blur` / close / unmount (no stale-closure
 * listener leak). The card is the glass element (glass on the moving surface
 * only, ADR-0012/D3); Overlay owns the scrim, which is never glass. Motion +
 * geometry resolve through `var(--lq-*)` tokens in `styles.css` (ADR-0003); the
 * active detent height is written to the `--lq-sheet-height` custom property
 * imperatively (the same carve-out the engine uses), never a JSX `style` literal.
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
  useEffect,
  useRef,
  useState,
} from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { useMergedRefs } from "../../shared/merge-refs"
import { Overlay } from "../../shared/overlay"
import { useControllableState } from "../../shared/use-controllable-state"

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

/**
 * Whether presentation motion can actually play — mirrors Overlay's gate: a
 * `matchMedia` environment (not SSR/jsdom) with reduced motion off. When it
 * can't, the enter/exit `data-glass-motion` stamp is skipped entirely (no
 * animation frame ever needs the downgrade, and nothing would lift it).
 */
const canAnimate = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Write the card's `--lq-sheet-height` and lift the `data-glass-motion`
 * downgrade once the height has SETTLED: immediately when the write is a no-op
 * (same value → the block-size transition will never fire), else on the card's
 * own block-size `transitionend`/`transitioncancel`. Keeping the stamp for the
 * whole snap matters because the animated resize re-runs the backdrop filter
 * over the changing region every frame (the warp is the main-thread killer).
 */
const settleHeight = (card: HTMLDivElement, vh: number): void => {
  const next = `${vh}dvh`
  if (card.style.getPropertyValue("--lq-sheet-height") === next) {
    card.removeAttribute("data-glass-motion")
  } else {
    const onSettle = (e: TransitionEvent): void => {
      if (e.target !== card || e.propertyName !== "block-size") return
      card.removeEventListener("transitionend", onSettle)
      card.removeEventListener("transitioncancel", onSettle)
      card.removeAttribute("data-glass-motion")
    }
    card.addEventListener("transitionend", onSettle)
    card.addEventListener("transitioncancel", onSettle)
  }
  card.style.setProperty("--lq-sheet-height", next)
}

/**
 * Props for {@link Sheet}.
 *
 * `ref` is narrowed to `Ref<HTMLDivElement>` (charter §4) — the concrete
 * `role="dialog"` GlassPrimitive `<div>` the sheet forwards it to.
 */
export interface SheetProps
  extends PresentationalProps<HTMLDivElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The sheet content — rendered inside the glass card (charter §8 slot role: content). */
  readonly children?: ReactNode

  /**
   * Available resting heights (SwiftUI `.presentationDetents`). The sheet opens
   * at the FIRST detent; dragging the top handle snaps between detents, and
   * dragging past the smallest one dismisses the sheet (when `dismissible`).
   * @defaultValue `["large"]`
   */
  readonly detents?: readonly SheetDetent[]

  /**
   * Whether the drag indicator (grabber) is shown — SwiftUI `.presentationDragIndicator`.
   * The pan region (the top edge) stays draggable either way; only the grabber
   * pill toggles.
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

  /** Fires with the next open state on every close path (Escape, scrim tap, drag past the smallest detent). */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * Whether Escape, a scrim tap, and a drag past the smallest detent dismiss the
   * sheet (`interactiveDismissDisabled`, inverse polarity). Escape / scrim are
   * forwarded to Overlay; drag-dismiss is gated here. Defaults to `true`.
   */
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
  const cardRef = useRef<HTMLDivElement | null>(null)

  // When a drag-to-dismiss releases, freeze the drag-release height here so the
  // Overlay exit slide continues from that height instead of the card snapping
  // back to the full detent on the exit remount (the "goes back then closes"
  // jump). Cleared on the next open.
  const dismissVh = useRef<number | null>(null)
  // Where the presentation motion stands: `"enter"` from mount/reopen until the
  // panel's enter-slide animationend, `"settled"` after. Drives the enter leg of
  // the `data-glass-motion` stamp (the Chrome warp downgrade — see glass.css).
  const motionRef = useRef<"enter" | "settled">("enter")
  const prevOpen = useRef(resolvedOpen)
  if (resolvedOpen && !prevOpen.current) {
    dismissVh.current = null
    motionRef.current = "enter"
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
    (el: HTMLDivElement | null): void => {
      cardRef.current = el
      if (el === null) return
      // Height on every attach (incl. the exit remount): the frozen drag-dismiss
      // height if closing mid-drag, else the resting detent. A drag never triggers
      // a re-render mid-gesture, so this never clobbers an in-flight drag height.
      el.style.setProperty("--lq-sheet-height", `${dismissVh.current ?? restingVh}dvh`)
      // Warp downgrade while the card is in presentation motion (glass.css):
      // stamped whenever the enter slide has not settled (mount / reopen — a
      // detents-driven re-attach at rest matches neither) or the card is the
      // exit remount (`!resolvedOpen` → the whole exit slide stays cheap; the
      // node unmounts at its end, so nothing needs to lift it). Skipped when
      // motion can't play at all (reduced motion / no matchMedia).
      if (canAnimate() && (motionRef.current === "enter" || !resolvedOpen)) {
        el.setAttribute("data-glass-motion", "")
      }
    },
    [restingVh, resolvedOpen],
  )

  // The consumer's inherited `ref` observes the same node — the glass dialog
  // card, the component's documented semantic root (charter §4 / P0.B6).
  const cardRefs = useMergedRefs<HTMLDivElement>(setCard, ref)

  // The in-flight drag: its pointer id + a teardown closure that removes every
  // listener and releases pointer capture. Held in a ref so the effects below
  // can end the gesture on close/unmount (no stale-closure leak, audit §6.4).
  const dragRef = useRef<{ pointerId: number; teardown: () => void } | null>(null)

  // Terminate a drag still in flight when the sheet closes (Escape / scrim tap
  // mid-drag) — the listeners must not outlive the open state.
  useEffect(() => {
    if (resolvedOpen) return
    const drag = dragRef.current
    if (drag === null) return
    drag.teardown()
    dragRef.current = null
    cardRef.current?.removeAttribute("data-dragging")
  }, [resolvedOpen])

  // …and on unmount, so an interrupted drag never leaves a window/handle
  // listener referencing a detached node.
  useEffect(
    () => () => {
      dragRef.current?.teardown()
      dragRef.current = null
    },
    [],
  )

  // Lift the enter-leg warp downgrade when the enter slide settles. The slide
  // runs on Overlay's PANEL (the card's parent), so listen there — and guard on
  // the target + keyframe name, because child animations bubble through the
  // panel too. Re-armed on every reopen (the open edge resets motionRef).
  useEffect(() => {
    if (!resolvedOpen) return
    const panel = cardRef.current?.parentElement
    if (panel == null) return
    const onEnd = (e: Event): void => {
      if (e.target !== panel || (e as globalThis.AnimationEvent).animationName !== "lq-sheet-in") return
      motionRef.current = "settled"
      cardRef.current?.removeAttribute("data-glass-motion")
    }
    panel.addEventListener("animationend", onEnd)
    return () => panel.removeEventListener("animationend", onEnd)
  }, [resolvedOpen])

  // The resize gesture — owned by the top pan region (`.lq-sheet-handle`), not
  // the card, so the body content stays interactive. Pointer capture keeps the
  // drag tracking when the pointer leaves the strip; the height tracks the
  // pointer 1:1, on release it snaps to the nearest detent, and (when
  // `dismissible`) dragging past halfway toward zero dismisses. Every listener
  // is registered together and torn down together (`end`), so cancel / lost
  // capture / blur / close / unmount all end the gesture cleanly.
  const onHandlePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const card = cardRef.current
    if (card === null || dragRef.current !== null) return
    const handle = event.currentTarget
    const { pointerId } = event
    const startY = event.clientY
    const startVh = restingVh
    card.setAttribute("data-dragging", "") // suppress the block-size snap transition
    // Warp downgrade for the whole gesture + the snap that follows it — the
    // per-frame resize re-filters the backdrop either way (glass.css). Lifted by
    // settleHeight once the release/abort height settles; a dismiss keeps it
    // through the exit slide instead (the exit remount re-stamps it anyway).
    card.setAttribute("data-glass-motion", "")
    try {
      handle.setPointerCapture(pointerId)
    } catch {
      // jsdom / unsupported: the window listeners below still track the gesture.
    }

    const heightAt = (clientY: number): number =>
      clamp(startVh - ((clientY - startY) / window.innerHeight) * 100, 0, 100)

    // Idempotent gesture teardown (the ref guard makes a repeat call a no-op).
    const end = (): void => {
      const drag = dragRef.current
      if (drag === null) return
      drag.teardown()
      dragRef.current = null
      card.removeAttribute("data-dragging")
    }

    const onMove = (moveEvent: PointerEvent): void => {
      if (moveEvent.pointerId !== pointerId) return
      card.style.setProperty("--lq-sheet-height", `${heightAt(moveEvent.clientY)}dvh`)
    }

    // Release: snap to the nearest detent, or dismiss past the smallest one —
    // but ONLY when dismissible (audit §6.4). A non-dismissible sheet snaps back
    // to the smallest detent instead of closing (parity with Escape / scrim).
    const onUp = (upEvent: PointerEvent): void => {
      if (upEvent.pointerId !== pointerId) return
      end()
      const current = heightAt(upEvent.clientY)
      const canDismiss = dismissible !== false
      let nearest = canDismiss ? 0 : Math.min(...stops) // the dismiss stop, or the smallest detent
      for (const stop of stops) {
        if (Math.abs(stop - current) < Math.abs(nearest - current)) nearest = stop
      }
      if (nearest === 0) {
        dismissVh.current = current // freeze so the exit slide continues from here
        setOpen(false)
        return
      }
      settleHeight(card, nearest) // animate the snap; lifts data-glass-motion on settle
      const index = stops.indexOf(nearest)
      if (index !== activeIndex) setActiveIndex(index)
    }

    // Interrupted gesture (pointercancel / lost capture / window blur): abort with
    // no dismissal, snapping back to the current resting detent.
    const abort = (abortEvent: Event): void => {
      if ("pointerId" in abortEvent && (abortEvent as PointerEvent).pointerId !== pointerId) return
      end()
      settleHeight(card, restingVh) // snap back; lifts data-glass-motion on settle
    }

    const registrations: readonly [EventTarget, string, EventListener][] = [
      [window, "pointermove", onMove as EventListener],
      [window, "pointerup", onUp as EventListener],
      [window, "pointercancel", abort as EventListener],
      [window, "blur", abort as EventListener],
      [handle, "lostpointercapture", abort as EventListener],
    ]
    for (const [target, type, listener] of registrations) target.addEventListener(type, listener)

    dragRef.current = {
      pointerId,
      teardown: () => {
        for (const [target, type, listener] of registrations) target.removeEventListener(type, listener)
        try {
          handle.releasePointerCapture(pointerId)
        } catch {
          // already released / unsupported — nothing to do.
        }
      },
    }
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
      >
        {/* Dedicated top pan region — owns the resize gesture, always rendered
            (the top edge is draggable even with the pill hidden). It is
            aria-hidden + decorative for AT; the grabber pill inside toggles
            with `dragIndicator`. */}
        <div className="lq-sheet-handle" aria-hidden="true" onPointerDown={onHandlePointerDown}>
          {dragIndicator === "visible" ? <span className="lq-sheet-grabber" /> : null}
        </div>
        <div className="lq-sheet-content">{children}</div>
      </GlassPrimitive>
    </Overlay>
  )
}
