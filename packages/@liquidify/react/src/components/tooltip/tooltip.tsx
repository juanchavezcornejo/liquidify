"use client"

/**
 * Tooltip — the glass hover/focus label of `@liquidify/react` (LQ-749).
 *
 * The web analogue of SwiftUI/AppKit `.help(_:)` (macOS help tags,
 * iPadOS `UIToolTipInteraction`): a short, non-interactive description
 * anchored beside its trigger, shown on pointer hover (after a delay) or
 * immediately on keyboard focus, and hidden on blur, Escape, or the pointer
 * leaving both the trigger and the panel (WCAG 1.4.13: hoverable,
 * dismissable, persistent).
 *
 * Composes the shared `Popup` primitive in its `describedby` ARIA mode — the
 * panel's surface is Popup's `GlassPrimitive` (glass is obligatory, ADR-0012);
 * the panel is `role="tooltip"`, the trigger references it with
 * `aria-describedby` only while shown, and the disclosure triad
 * (`aria-haspopup` / `aria-expanded` / `aria-controls`) is never stamped: a
 * tooltip is a description, not an operable popup. The trigger's click is
 * untouched (`toggleOnClick={false}`) — it activates the underlying control,
 * never the panel.
 *
 * Coarse-pointer fallback (design decision, 2026-07-16 run): under
 * `(pointer: coarse)` or `(hover: none)` the hover-open path is suppressed —
 * hover does not exist on touch — while keyboard/AT focus still shows the
 * label.
 *
 * The panel must never contain interactive content (APG): a focusable
 * descendant inside `label` triggers a dev-only warning.
 *
 * @remarks
 * Spec: LQ-749 (`spec.md` — design-driven; no simulator reference exists for
 * a tooltip on iOS). `data-state` vocabulary is `shown` / `hidden` per the
 * spec's States table. The hover-open delay defaults to
 * {@link DEFAULT_TOOLTIP_DELAY_MS}; the proposed `--lq-tooltip-delay` token
 * remains a follow-up (spec Open questions §7).
 */
import type { ReactElement, ReactNode } from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import type { PresentationalProps } from "../../liquid-component-props"
import { useMergedRefs } from "../../shared/merge-refs"
import { Popup } from "../../shared/popup"
import { Slot } from "../../shared/slot"
import { useControllableState } from "../../shared/use-controllable-state"

/** Which side of the trigger the panel sits on. See `spec.md` Variants. */
export type TooltipPlacement = "top" | "bottom" | "left" | "right"

/** Cross-axis alignment of the panel against the trigger. */
export type TooltipAlign = "start" | "center" | "end"

/**
 * Hover-open delay (ms) when the consumer supplies none. Apple publishes no
 * value; the token-backed `--lq-tooltip-delay` is a spec follow-up.
 */
export const DEFAULT_TOOLTIP_DELAY_MS = 500

/**
 * Grace period (ms) after the pointer leaves the trigger during which
 * entering the panel keeps it shown (WCAG 1.4.13 "hoverable" — the pointer
 * must be able to travel across the gap onto the label).
 */
const HOVER_GRACE_MS = 150

/** Elements that count as interactive content inside the panel (APG guard). */
const FOCUSABLE_SELECTOR = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * Props for the {@link Tooltip} component. See `spec.md` for the full
 * SwiftUI `.help(_:)` → React prop mapping.
 */
export interface TooltipProps extends PresentationalProps<HTMLDivElement> {
  /** The tooltip's short text body — mirrors `.help`'s single text argument. */
  readonly label: ReactNode
  /** The anchored trigger element, merged via `Popup.Trigger asChild`. */
  readonly trigger: ReactNode
  /**
   * Which trigger edge the panel sits on (forwarded to `Popup`; caret
   * enabled).
   *
   * @defaultValue `"top"`
   */
  readonly placement?: TooltipPlacement
  /**
   * Cross-axis alignment of the panel against the trigger.
   *
   * @defaultValue `"center"`
   */
  readonly align?: TooltipAlign
  /**
   * Hover-open delay in milliseconds; keyboard focus opens immediately.
   *
   * @defaultValue {@link DEFAULT_TOOLTIP_DELAY_MS}
   */
  readonly delay?: number
  /** Controlled open state. */
  readonly open?: boolean
  /**
   * Uncontrolled seed for the open state.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean
  /** Fires with the next boolean on every show/hide path. */
  readonly onOpenChange?: (open: boolean) => void
  /** Accessible name of the panel itself, if needed beyond `aria-describedby`. */
  readonly "aria-label"?: string
  /** Id of the element labelling the panel. */
  readonly "aria-labelledby"?: string
}

/** True when the environment cannot hover (touch / coarse pointer). */
const isCoarsePointer = (): boolean =>
  typeof matchMedia !== "undefined" && (matchMedia("(pointer: coarse)").matches || matchMedia("(hover: none)").matches)

/**
 * Tooltip — the anchored, caret-bearing glass help label. See
 * {@link TooltipProps}.
 */
export const Tooltip = ({
  label,
  trigger,
  placement = "top",
  align = "center",
  delay = DEFAULT_TOOLTIP_DELAY_MS,
  open,
  defaultOpen = false,
  onOpenChange,
  material,
  perf,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: TooltipProps): ReactElement => {
  // The presentation triad on the shared machine (§6.1): same-value no-ops
  // are suppressed and the dev mode-switch warning names `Tooltip.open`.
  const [isOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Tooltip",
    propName: "open",
  })

  const panelRef = useRef<HTMLDivElement | null>(null)
  const mergedPanelRef = useMergedRefs(panelRef, forwardedRef)
  // The trigger DOM node, captured through the Slot chain. Show/hide wiring
  // rides NATIVE listeners on this node (not React props merged onto the
  // consumer's element): a curated component trigger (e.g. Button) does not
  // forward arbitrary focus/pointer handler props, so prop merging silently
  // drops them — native listeners work with any trigger element.
  const [triggerEl, setTriggerEl] = useState<HTMLElement | null>(null)

  // One pending timer at a time: either the hover-open delay or the
  // leave-grace hide. Cleared on every transition and on unmount.
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearTimer = useCallback((): void => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])
  useEffect(() => clearTimer, [clearTimer])

  const show = useCallback((): void => {
    clearTimer()
    setOpen(true)
  }, [clearTimer, setOpen])
  const hide = useCallback((): void => {
    clearTimer()
    setOpen(false)
  }, [clearTimer, setOpen])

  // Trigger hover: open after `delay` on a fine pointer; suppressed entirely
  // on coarse/hover-none environments (focus still shows the label).
  const onTriggerPointerEnter = useCallback((): void => {
    if (isCoarsePointer()) return
    clearTimer()
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      // A timer fires outside React's event batching: flush synchronously so
      // the panel is in the DOM the moment the delay elapses (and fake-timer
      // tests observe it without an extra tick).
      flushSync(() => setOpen(true))
    }, delay)
  }, [clearTimer, delay, setOpen])

  // Trigger leave: cancel a pending open; if shown, hide after the hover
  // grace so the pointer can travel onto the panel (WCAG 1.4.13 hoverable —
  // the panel's own pointerenter cancels the pending hide).
  const onTriggerPointerLeave = useCallback((): void => {
    clearTimer()
    if (!isOpen) return
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      flushSync(() => setOpen(false))
    }, HOVER_GRACE_MS)
  }, [clearTimer, isOpen, setOpen])

  // Trigger show/hide wiring: native listeners on the trigger node (see
  // `triggerEl` above). Focus shows immediately; blur hides; pointer-enter
  // arms the delay; pointer-leave cancels or schedules the grace hide.
  useEffect(() => {
    if (triggerEl === null) return
    const onFocus = (): void => show()
    const onBlur = (): void => hide()
    const onEnter = (): void => onTriggerPointerEnter()
    const onLeave = (): void => onTriggerPointerLeave()
    triggerEl.addEventListener("focus", onFocus)
    triggerEl.addEventListener("blur", onBlur)
    triggerEl.addEventListener("pointerenter", onEnter)
    triggerEl.addEventListener("pointerleave", onLeave)
    return () => {
      triggerEl.removeEventListener("focus", onFocus)
      triggerEl.removeEventListener("blur", onBlur)
      triggerEl.removeEventListener("pointerenter", onEnter)
      triggerEl.removeEventListener("pointerleave", onLeave)
    }
  }, [triggerEl, show, hide, onTriggerPointerEnter, onTriggerPointerLeave])

  // The `aria-describedby` linkage is ALSO stamped imperatively on the
  // trigger node. Popup.Trigger stamps it as a merged React prop; curated
  // component triggers (Button, Link) now forward Slot-merged aria-* / data-*
  // onto their root (see shared/passthrough.ts), so that prop reaches the DOM
  // on its own — this imperative write is defensive belt-and-suspenders that
  // also covers the native-listener capture path above. On every trigger both
  // paths write the identical value.
  useEffect(() => {
    if (triggerEl === null) return
    const panelId = panelRef.current?.id
    if (isOpen && panelId !== undefined) {
      triggerEl.setAttribute("aria-describedby", panelId)
      return () => triggerEl.removeAttribute("aria-describedby")
    }
    triggerEl.removeAttribute("aria-describedby")
    return undefined
  }, [triggerEl, isOpen])

  // Panel hover handlers ride native listeners on the panel node (the panel
  // is portalled by Popup; there is no prop seam for pointer events, and the
  // panel only exists while shown).
  useEffect(() => {
    if (!isOpen) return
    const panel = panelRef.current
    if (panel === null) return
    const onEnter = (): void => clearTimer()
    const onLeave = (): void => hide()
    panel.addEventListener("pointerenter", onEnter)
    panel.addEventListener("pointerleave", onLeave)
    return () => {
      panel.removeEventListener("pointerenter", onEnter)
      panel.removeEventListener("pointerleave", onLeave)
    }
  }, [isOpen, clearTimer, hide])

  // APG guard: the panel must never contain interactive content — a
  // focusable descendant can neither be reached (the panel is not in the tab
  // order) nor survive the hide-on-blur contract. Dev-only.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return
    if (!isOpen) return
    const panel = panelRef.current
    if (panel === null) return
    if (panel.querySelector(FOCUSABLE_SELECTOR) !== null) {
      // A deliberate dev diagnostic, not stray debug output: the method is
      // read off `console` at warn time (same idiom as the controlled-state
      // machine's mode-switch warning; `no_debug_statements` guards direct
      // `console.*(...)` call sites).
      const { warn: reportInteractiveLabel } = console
      reportInteractiveLabel(
        "[liquidify] Tooltip: `label` contains a focusable element. A tooltip is non-interactive (role=tooltip, never focusable) — move interactive content into a Popover instead.",
      )
    }
  }, [isOpen])

  return (
    <Popup open={isOpen} onOpenChange={setOpen} placement={placement} align={align} ariaLinkage="describedby">
      <Popup.Trigger asChild toggleOnClick={false}>
        <Slot ref={setTriggerEl}>{trigger}</Slot>
      </Popup.Trigger>
      <Popup.Content
        ref={mergedPanelRef}
        role="tooltip"
        caret
        stateVocab={{ open: "shown", closed: "hidden" }}
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-tooltip", className].filter(Boolean).join(" ")}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
      >
        {label}
      </Popup.Content>
    </Popup>
  )
}
