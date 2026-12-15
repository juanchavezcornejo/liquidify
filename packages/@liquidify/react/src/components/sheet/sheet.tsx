"use client"

import {
  type AriaAttributes,
  type ReactElement,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { requireAccessibleName, requireText, requireTextCallback } from "../../shared/consumer-text"
/**
 * Modal bottom sheet with an opaque, theme-aware surface. Composes Overlay's
 * scrim, focus trap, and dismissal with detent heights, a draggable surround,
 * and token-based corner radii. The ref targets the solid dialog div. Sheet
 * deliberately exposes no glass material, performance, or background options.
 */
import { coerceFinite } from "../../shared/finite"
import { useMergedRefs } from "../../shared/merge-refs"
import { Overlay } from "../../shared/overlay"
import { useControllableState } from "../../shared/use-controllable-state"

export type { ControlProps } from "../../liquid-component-props"

/**
 * A resting height for a {@link Sheet} — the web analogue of SwiftUI
 * `PresentationDetent`. Named stops or a `{ fraction }` of the viewport height
 * (`.fraction(_:)`, `0`–`1`). Finite fractions clamp to that range;
 * nonfinite fractions use the existing `large` stop (100dvh).
 */
export type SheetDetent = "medium" | "large" | "full" | { readonly fraction: number }

/** Whether the sheet shows its drag indicator (grabber) — SwiftUI `.presentationDragIndicator`. */
export type SheetDragIndicator = "visible" | "hidden"

/**
 * Top corner radius of the sheet card — SwiftUI `.presentationCornerRadius`, as
 * a `--lq-radius-*` token key (freeform lengths would break ADR-0003).
 */
export type SheetCornerRadius = "10" | "14" | "22"

/** Named-detent → viewport-height percentage; large and full both use 100dvh. */
const DETENT_VH: Record<"medium" | "large" | "full", number> = {
  medium: 50,
  large: 100,
  full: 100,
}

const compactLandscapeQuery = "(orientation: landscape) and (max-height: 31.25rem)"
const isCompactLandscape = (): boolean => window.matchMedia?.(compactLandscapeQuery).matches ?? false
const serverLandscape = (): boolean => false

function subscribeLandscape(onChange: () => void): () => void {
  const query = window.matchMedia?.(compactLandscapeQuery)
  query?.addEventListener?.("change", onChange)
  return () => query?.removeEventListener?.("change", onChange)
}

/** Clamp `n` to the inclusive `[lo, hi]` range. */
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))

/** Finite fractions clamp to 0–100; nonfinite fractions use the named large default. */
const detentVh = (detent: SheetDetent): number =>
  typeof detent === "object"
    ? clamp(coerceFinite(detent.fraction, DETENT_VH.large / 100) * 100, 0, 100)
    : DETENT_VH[detent]

/** Update the resting detent height after a release or interrupted drag. */
const settleHeight = (card: HTMLDivElement, vh: number): void => {
  card.style.setProperty("--lq-sheet-height", `${vh}dvh`)
}

/**
 * Props for {@link Sheet}.
 *
 * `ref` is narrowed to `Ref<HTMLDivElement>` (charter §4) — the concrete
 * `role="dialog"` solid `<div>` the sheet forwards it to.
 */
interface SheetBaseProps extends ControlProps<HTMLDivElement>, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Places the sheet’s content inside its card.
   * @remarks children role: `content`.
   */
  readonly children?: ReactNode

  /**
   * Fits the sheet to its content or sizes it to the supported detents.
   * @defaultValue "detents"
   */
  readonly height?: "content" | "detents"

  /**
   * Sets the resting heights. The first entry sets the opening height. Content height ignores this prop.
   * @defaultValue - Landscape up to 31.25rem tall → ["medium"]
   * - Other viewports → ["large"]
   * - Content height → unused
   */
  readonly detents?: readonly SheetDetent[]

  /**
   * Controls whether the grabber is visible. Hiding it leaves dragging available.
   * @defaultValue `"visible"`
   */
  readonly dragIndicator?: SheetDragIndicator

  /** Consumer-owned name, required when multiple effective detents expose the resize control. */
  readonly resizeLabel?: string
  /** Complete consumer-owned announcement for a resting height in viewport percent. */
  readonly getResizeValueText?: (vh: number) => string

  /**
   * Selects the radius token for the card’s top corners.
   * @defaultValue `"22"`
   */
  readonly cornerRadius?: SheetCornerRadius

  /**
   * Sets visibility in controlled mode. Omit it to let the component manage visibility from defaultOpen.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state (default `false`).
   * @defaultValue false
   */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every close path (Escape, scrim tap, drag past the smallest detent). */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * Whether Escape, a scrim tap, and a drag past the smallest detent dismiss the
   * sheet (`interactiveDismissDisabled`, inverse polarity). Escape / scrim are
   * forwarded to Overlay; drag-dismiss is gated here. Defaults to `true`.
   * @defaultValue true
   */
  readonly dismissible?: boolean
}

interface SheetContentProps extends SheetBaseProps {
  readonly height: "content"
}
interface SheetSingleDetentProps extends SheetBaseProps {
  /**
   * Fits the sheet to its content or sizes it to the supported detents.
   * @defaultValue "detents"
   */
  readonly height?: "detents"
  /**
   * Sets the resting heights. The first entry sets the opening height. Content height ignores this prop.
   * @defaultValue - Landscape up to 31.25rem tall → ["medium"]
   * - Other viewports → ["large"]
   * - Content height → unused
   */
  readonly detents?: readonly [] | readonly [SheetDetent]
}
interface SheetResizableProps extends SheetBaseProps {
  /**
   * Fits the sheet to its content or sizes it to the supported detents.
   * @defaultValue "detents"
   */
  readonly height?: "content" | "detents"
  readonly detents: readonly SheetDetent[]
  readonly resizeLabel: string
  readonly getResizeValueText: (vh: number) => string
}
interface SheetContentLabelProps extends SheetContentProps {
  readonly "aria-label": string
}
interface SheetContentReferenceProps extends SheetContentProps {
  readonly "aria-labelledby": string
}
interface SheetSingleDetentLabelProps extends SheetSingleDetentProps {
  readonly "aria-label": string
}
interface SheetSingleDetentReferenceProps extends SheetSingleDetentProps {
  readonly "aria-labelledby": string
}
interface SheetResizableLabelProps extends SheetResizableProps {
  readonly "aria-label": string
}
interface SheetResizableReferenceProps extends SheetResizableProps {
  readonly "aria-labelledby": string
}
export type SheetProps =
  | SheetContentLabelProps
  | SheetContentReferenceProps
  | SheetSingleDetentLabelProps
  | SheetSingleDetentReferenceProps
  | SheetResizableLabelProps
  | SheetResizableReferenceProps

/**
 * The modal sheet. See {@link SheetProps}.
 */
export const Sheet = ({
  children,
  height = "detents",
  detents,
  dragIndicator = "visible",
  resizeLabel,
  getResizeValueText,
  cornerRadius = "22",
  open,
  defaultOpen = false,
  onOpenChange,
  dismissible,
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

  const compact = useSyncExternalStore(subscribeLandscape, isCompactLandscape, serverLandscape)
  const defaultStop: SheetDetent = compact ? "medium" : "large"
  const choices = detents?.length ? detents : [defaultStop]
  const resolveStop = (stop: SheetDetent): number => (compact && stop === "medium" ? 85 : detentVh(stop))
  const stops = choices.map(resolveStop)
  requireAccessibleName(ariaLabel, ariaLabelledby, "Sheet")
  const orderedStops = [...new Set(stops)].sort((a, b) => a - b)
  const resizable = height === "detents" && orderedStops.length > 1
  if (resizable) requireText(resizeLabel, "Sheet.resizeLabel")
  const resizeValueText = resizable ? requireTextCallback(getResizeValueText, "Sheet.getResizeValueText") : undefined
  const firstVh = stops[0] ?? DETENT_VH.large
  const stopsKey = stops.join(",")
  // Retain the logical stop across rotation. If a caller removes it, keep
  // the nearest remaining height, independent of the order of the stops.
  const [active, setActive] = useState<SheetDetent>(choices[0] ?? defaultStop)
  const activeVh = resolveStop(active)
  const prevOpen = useRef(resolvedOpen)
  const reopening = resolvedOpen && !prevOpen.current
  const nearestVh = orderedStops.reduce(
    (nearest, stop) => (Math.abs(stop - activeVh) < Math.abs(nearest - activeVh) ? stop : nearest),
    orderedStops[0] ?? DETENT_VH.large,
  )
  const restingVh = !resolvedOpen ? activeVh : reopening ? firstVh : nearestVh
  const stopAt = (vh: number): SheetDetent => choices[stops.indexOf(vh)] ?? defaultStop
  const restingStop = stopAt(restingVh)
  const sameStop =
    typeof active === "object" && typeof restingStop === "object" ? activeVh === restingVh : active === restingStop
  if (resolvedOpen && !sameStop) setActive(restingStop)
  const resizeStatusId = useId()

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
  const latestOpen = useRef(resolvedOpen)
  latestOpen.current = resolvedOpen
  const pendingSettlement = useRef(0)
  if (reopening) {
    dismissVh.current = null
  }
  prevOpen.current = resolvedOpen

  const setCard = useCallback(
    (el: HTMLDivElement | null): void => {
      cardRef.current = el
      if (el === null) return
      // Height on every attach (incl. the exit remount): the frozen drag-dismiss
      // height if closing mid-drag, else the resting detent. A drag never triggers
      // a re-render mid-gesture, so this never clobbers an in-flight drag height.
      el.style.setProperty(
        "--lq-sheet-height",
        dismissVh.current !== null ? `${dismissVh.current}dvh` : height === "content" ? "auto" : `${restingVh}dvh`,
      )
    },
    [restingVh, height],
  )

  // The consumer's inherited `ref` observes the same node — the solid dialog
  // card, the component's documented semantic root (charter §4 / P0.B6).
  const cardRefs = useMergedRefs<HTMLDivElement>(setCard, ref)

  // The in-flight drag: its pointer id + a teardown closure that removes every
  // listener and releases pointer capture. Held in a ref so the effects below
  // can end the gesture on close/unmount (no stale-closure leak, audit §6.4).
  const dragRef = useRef<{ pointerId: number; teardown: () => void } | null>(null)

  const cancelDrag = useCallback((): void => {
    const drag = dragRef.current
    dragRef.current = null
    drag?.teardown()
    cardRef.current?.removeAttribute("data-dragging")
  }, [])

  // A newly supplied set/mode owns the next gesture. End the previous closure
  // before another pointer event can write an obsolete stop or dismiss.
  useLayoutEffect(() => {
    // The key represents values, not array identity: ordinary parent renders
    // with equivalent detents must not interrupt a gesture.
    void stopsKey
    pendingSettlement.current++
    if (!resolvedOpen) return
    cancelDrag()
    dismissVh.current = null
    cardRef.current?.style.setProperty("--lq-sheet-height", height === "content" ? "auto" : `${restingVh}dvh`)
  }, [stopsKey, height, restingVh, resolvedOpen, cancelDrag])

  // Terminate a drag still in flight when the sheet closes (Escape / scrim tap
  // mid-drag) — the listeners must not outlive the open state.
  useEffect(() => {
    if (resolvedOpen) return
    cancelDrag()
  }, [resolvedOpen, cancelDrag])

  // …and on unmount, so an interrupted drag never leaves a window/handle
  // listener referencing a detached node.
  useEffect(
    () => () => {
      pendingSettlement.current++
      cancelDrag()
    },
    [cancelDrag],
  )

  const resizeTo = (next: number): void => {
    cancelDrag()
    pendingSettlement.current++
    dismissVh.current = null
    if (cardRef.current !== null) settleHeight(cardRef.current, next)
    setActive(stopAt(next))
  }

  const onResizeKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const index = orderedStops.indexOf(restingVh)
    let next: number | undefined
    if (event.key === "ArrowUp") next = orderedStops[Math.min(index + 1, orderedStops.length - 1)]
    else if (event.key === "ArrowDown") next = orderedStops[Math.max(index - 1, 0)]
    else if (event.key === "Home") next = orderedStops[0]
    else if (event.key === "End") next = orderedStops[orderedStops.length - 1]
    if (next === undefined) return
    event.preventDefault()
    resizeTo(next)
  }

  // The resize gesture — shared by the handle and the surrounding drag area.
  // The content sits above that area and keeps native input/scroll behavior.
  // Pointer capture keeps tracking outside the initial hit area; height follows the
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
    const startVh = height === "content" ? (card.getBoundingClientRect().height / window.innerHeight) * 100 : restingVh
    const dragStops = height === "content" ? [startVh] : stops
    const restoreHeight = (): void => {
      if (height === "content") card.style.setProperty("--lq-sheet-height", "auto")
      else settleHeight(card, restingVh)
    }
    card.setAttribute("data-dragging", "") // suppress the block-size snap transition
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
      dragRef.current = null
      drag.teardown()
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
      let nearest = canDismiss ? 0 : Math.min(...dragStops) // the dismiss stop, or the smallest detent
      for (const stop of dragStops) {
        if (Math.abs(stop - current) < Math.abs(nearest - current)) nearest = stop
      }
      if (nearest === 0) {
        dismissVh.current = current // freeze so the exit slide continues from here
        settleHeight(card, current)
        const settlement = ++pendingSettlement.current
        setOpen(false)
        // An accepted synchronous close commits before this microtask, keeping
        // the exact release height through exit. A controlled refusal instead
        // restores the allowed stop; a later close starts from that settled state.
        queueMicrotask(() => {
          if (settlement !== pendingSettlement.current || !latestOpen.current || cardRef.current !== card) return
          dismissVh.current = null
          restoreHeight()
        })
        return
      }
      if (height === "content") {
        restoreHeight()
        return
      }
      settleHeight(card, nearest) // animate the snap
      setActive(stopAt(nearest))
    }

    // Interrupted gesture (pointercancel / lost capture / window blur): abort with
    // no dismissal, snapping back to the current resting detent.
    const abort = (abortEvent: Event): void => {
      if ("pointerId" in abortEvent && (abortEvent as PointerEvent).pointerId !== pointerId) return
      end()
      restoreHeight() // snap back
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
      <div
        ref={cardRefs}
        className={["lq-sheet", className].filter(Boolean).join(" ")}
        data-corner={cornerRadius}
        data-height={height}
        data-full={height === "detents" && restingStop === "full" ? "" : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        tabIndex={-1}
      >
        {/* The background hit area covers padding and gaps around the content.
            Keeping touch-action on this sibling (not the card) lets content
            retain native scrolling, text selection, and control interactions. */}
        <div className="lq-sheet-drag-area" aria-hidden="true" onPointerDown={onHandlePointerDown} />
        {/* The handle keeps its layout space even when the pill is hidden. */}
        <div className="lq-sheet-handle" aria-hidden="true" onPointerDown={onHandlePointerDown}>
          {dragIndicator === "visible" ? <span className="lq-sheet-grabber" aria-hidden="true" /> : null}
        </div>
        {height === "detents" && orderedStops.length > 1 ? (
          <>
            <button
              type="button"
              className="lq-sheet-resize"
              aria-label={resizeLabel}
              aria-describedby={resizeStatusId}
              onKeyDown={onResizeKeyDown}
              onClick={() => resizeTo(orderedStops.find((stop) => stop > restingVh) ?? orderedStops[0] ?? firstVh)}
            />
            <span id={resizeStatusId} className="lq-sheet-resize-status" aria-live="polite">
              {resizeValueText?.(restingVh)}
            </span>
          </>
        ) : null}
        <div className="lq-sheet-content">
          <div className="lq-sheet-body">{children}</div>
        </div>
      </div>
    </Overlay>
  )
}
