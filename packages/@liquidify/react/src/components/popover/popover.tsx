"use client"

import { type ReactElement, type ReactNode, useCallback, useLayoutEffect, useRef } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
/**
 * Popover — the anchored free-form disclosure of the
 * `@liquidify/react` package (LQ-726).
 *
 * The web analogue of SwiftUI
 * `.popover(isPresented:attachmentAnchor:arrowEdge:content:)`: a floating glass
 * bubble anchored to its trigger (contrast {@link ActionSheet}, which shares
 * the primitive but carries role-coded rows). It composes the shared
 * {@link Popup} primitive (portal, anchoring, dismissal, ARIA) with a
 * `role="dialog"` panel carrying arbitrary free-form `children` — contrast
 * ActionSheet's role-coded `actions[]` `role="menu"` rows.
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
 * ADR-0012/D3, inheriting the enclosing Material like Alert and ActionSheet); Popover
 * styles its content only and never mounts the engine itself.
 *
 * The open state is a *presentation* triad (`open` / `defaultOpen` /
 * `onOpenChange`, ADR-0015), owned by the shared `useControllableState` machine
 * (§6.1) and forwarded to Popup as controlled — the same-value no-op policy and
 * the dev mode-switch warning (naming `Popover.open`) come for free; it is NOT a
 * value-bearing axis.
 *
 * Closing eventually unmounts the body after any exit animation. Keep editable
 * draft state above Popover when work must survive dismissal and reopening;
 * child-local state and uncontrolled input values reset when remounted. Outside
 * taps, focus loss and ordinary Escape only change presentation. Applications
 * choose when Save commits a draft and when an explicit Cancel discards it.
 * Composing Escape remains available to the input method and does not dismiss.
 *
 * @example
 * ```tsx
 * <Popover trigger={<Button>Details</Button>}>
 *   <Text>Free-form popover content.</Text>
 * </Popover>
 * ```
 */
import { requireAccessibleName } from "../../shared/consumer-text"
import { useMergedRefs } from "../../shared/merge-refs"
import { Popup, type PopupPlacement } from "../../shared/popup"
import { useControllableState } from "../../shared/use-controllable-state"

export type { PresentationalProps } from "../../liquid-component-props"

/** Public alias of the internal Popup placement (mirrors `ActionSheetPlacement`). */
export type PopoverPlacement = PopupPlacement

/** Cross-axis alignment of the bubble against the trigger. */
export type PopoverAlign = "start" | "center" | "end"

/** Props for {@link Popover}. */
interface PopoverBaseProps extends PresentationalProps<HTMLDivElement> {
  /**
   * A single interactive or focusable element that opens and anchors the popover.
   * Custom components must pass the supplied props and ref to their focusable DOM element. Fragments,
   * text, arrays, and null are not supported.
   */
  readonly trigger: ReactElement

  /** Free-form body of the bubble. */
  readonly children: ReactNode

  /**
   * Chooses which side of the trigger displays the popover.
   * @defaultValue "bottom"
   */
  readonly placement?: PopoverPlacement

  /**
   * Aligns the popover along the trigger’s cross axis.
   * @defaultValue "center"
   */
  readonly align?: PopoverAlign

  /**
   * Sets visibility in controlled mode. Omit it to let the component manage visibility from defaultOpen.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state (default `false`).
   * @defaultValue false
   */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every open/close path (Escape, outside tap, focus-loss). */
  readonly onOpenChange?: (open: boolean) => void

  /** Consumer-owned panel name; required unless aria-labelledby is supplied. */
  readonly "aria-label"?: string

  /** Id of the element labelling the panel. */
  readonly "aria-labelledby"?: string
}

interface PopoverLabelProps extends PopoverBaseProps {
  readonly "aria-label": string
}
interface PopoverReferenceProps extends PopoverBaseProps {
  readonly "aria-labelledby": string
}
export type PopoverProps = PopoverLabelProps | PopoverReferenceProps

/** Observe the mounted Popup-owned body, including a portal attached after hydration. */
const observeBodyOverflow = (panel: HTMLDivElement): (() => void) => {
  // Popup.Content always supplies this direct inner body; consumer children live inside it.
  const inner = panel.querySelector<HTMLDivElement>(":scope > .lq-popup-content-inner") as HTMLDivElement
  const update = (): void => {
    // A one-pixel rounding difference is not a useful scroll viewport (Firefox text metrics).
    const scrollable = inner.scrollHeight > inner.clientHeight + 1
    inner.toggleAttribute("data-scrollable", scrollable)
    if (scrollable) {
      if (inner.getAttribute("tabindex") !== "0") inner.setAttribute("tabindex", "0")
    } else inner.removeAttribute("tabindex")
  }
  const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update)
  const observeContent = (): void => {
    resize?.disconnect()
    resize?.observe(panel)
    resize?.observe(inner)
    for (const child of inner.children) resize?.observe(child)
  }
  update()
  observeContent()
  const mutations = new MutationObserver(() => {
    observeContent()
    update()
  })
  // Include consumer style/class/hidden changes, without observing our own data/tabindex writes.
  mutations.observe(inner, {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["style", "class", "hidden"],
  })
  document.fonts?.addEventListener("loadingdone", update)
  return () => {
    resize?.disconnect()
    mutations.disconnect()
    document.fonts?.removeEventListener("loadingdone", update)
  }
}

/**
 * The anchored free-form disclosure. See {@link PopoverProps}.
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

  requireAccessibleName(ariaLabel, ariaLabelledby, "Popover")
  const resolvedAriaLabel = ariaLabel

  const panelRef = useRef<HTMLDivElement | null>(null)
  const stopRef = useRef<(() => void) | null>(null)
  const openRef = useRef(resolvedOpen)
  openRef.current = resolvedOpen
  const stopObservation = useCallback((): void => {
    const stop = stopRef.current
    stopRef.current = null
    stop?.()
  }, [])
  const ownPanel = useCallback(
    (node: HTMLDivElement | null) => {
      stopObservation()
      panelRef.current = node
      if (node !== null && openRef.current) stopRef.current = observeBodyOverflow(node)
      return () => {
        if (panelRef.current === node) {
          stopObservation()
          panelRef.current = null
        }
      }
    },
    [stopObservation],
  )
  const mergedPanelRef = useMergedRefs(ownPanel, ref)

  // Ref attachment owns initial setup: defaultOpen hydration can attach the client-only
  // portal after this component's first effect. Open edges restart an exit-held node;
  // close/unmount/StrictMode cleanup stops observation without changing its exit pixels.
  useLayoutEffect(() => {
    if (!resolvedOpen) stopObservation()
    else if (panelRef.current !== null && stopRef.current === null) {
      stopRef.current = observeBodyOverflow(panelRef.current)
    }
    return stopObservation
  }, [resolvedOpen, stopObservation])

  return (
    <Popup open={resolvedOpen} onOpenChange={setOpen} placement={placement} align={align} hasPopup="dialog">
      <Popup.Trigger asChild>{trigger}</Popup.Trigger>
      <Popup.Content
        ref={mergedPanelRef}
        role="dialog"
        closeOnFocusOut
        focusOnOpen
        material={material}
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
