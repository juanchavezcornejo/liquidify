"use client"

/**
 * Popup — the shared anchored-popover primitive of the `@liquidify/react`
 * package (LQ-726).
 *
 * A compound `Popup` / `Popup.Trigger` / `Popup.Content` that floats a glass
 * panel anchored to its trigger: ActionSheet, ContextMenu, and Picker's menu
 * (and future anchored surfaces) build on it. The machinery: portal to `<body>`
 * (so no ancestor `overflow` clips it), production-grade positioning through
 * the shared geometry layer (`src/shared/positioning.ts`, audit §6.3/§16.9 —
 * collision flip, shift, viewport padding, available-size custom properties,
 * and logical `start`/`end` placement resolved against the document direction
 * for RTL), Escape + outside-pointerdown dismissal (focus returns to the
 * trigger on Escape), reflow tracking on scroll/resize, a `color-scheme`
 * re-stamp across the portal, and ARIA `haspopup`/`expanded`/`controls`
 * linkage.
 *
 * **Named `Popup`, not `Popover`**, deliberately: a different `Popover`
 * component (with its own behaviour) ships later, so this reserves the name and
 * the `lq-popup-` CSS namespace. Lives at `src/shared/` (skips the five-file
 * `component_files` convention) and is never exported from the package barrel —
 * a building block, like Thumb / Track / Overlay.
 *
 * @remarks
 * - **Controlled triad** (ADR-0015): `open` / `defaultOpen` / `onOpenChange` —
 *   a *presentation* triad (open/closed), not a value-bearing axis. Owned by
 *   the shared `useControllableState` machine (§6.1).
 * - **Glass on the panel only** (`Popup.Content`), via `GlassPrimitive`; the
 *   trigger carries no glass (mirrors Toggle's moving-element rule).
 * - The panel is portalled out of the `<Theme>` DOM subtree, so the enclosing
 *   scheme is re-stamped on it for `light-dark()` token resolution.
 * - Geometry contract (§6.3): `data-placement` carries the RESOLVED physical
 *   side (after flip and logical resolution) and `data-align` the requested
 *   cross-axis alignment; the panel is stamped with `--lq-popup-x` /
 *   `--lq-popup-y` (viewport px of its top-left corner),
 *   `--lq-popup-available-width` / `--lq-popup-available-height` (px of space
 *   on the resolved side — the panel max-sizes itself against them so long
 *   content scrolls instead of overflowing), `--lq-popup-anchor-width` (px of
 *   the measured trigger, so a width-matching panel can seat itself at least as
 *   wide as its anchor).
 *
 * @example
 * ```tsx
 * <Popup placement="top">
 *   <Popup.Trigger>Show actions</Popup.Trigger>
 *   <Popup.Content role="menu">
 *     <button type="button">Take Photo</button>
 *   </Popup.Content>
 * </Popup>
 * ```
 */
import { autoUpdate } from "@floating-ui/dom"
import { type GlassMaterial, type GlassPerf, GlassPrimitive, useThemeContext } from "@liquidify/glass"
import {
  type AnimationEvent,
  type AriaAttributes,
  type AriaRole,
  createContext,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { createPortal, flushSync } from "react-dom"
import { ownDescriptionToken } from "./description-token"
import { focusableWithin } from "./focus-navigation"
import type { MenuRowAriaRole } from "./menu-row"
import { useMergedRefs } from "./merge-refs"
import {
  type Alignment,
  type LogicalSide,
  observeAnchoredPosition,
  type PhysicalSide,
  resolveLogicalSide,
} from "./positioning"
import {
  canRestoreLayerFocus,
  isFrontmostLayer,
  layerContains,
  ownedLayerRoots,
  PresentationActivityContext,
  type PresentationLayer,
  PresentationLayerContext,
  refreshPresentationLayers,
  usePresentationLayer,
} from "./presentation-layer"
import { Slot } from "./slot"
import { useControllableState } from "./use-controllable-state"

/**
 * Which side of the trigger the panel sits on.
 * `"start"` / `"end"` are logical: they resolve against the document direction
 * (LTR: start→left, end→right; RTL mirrored).
 */
export type PopupPlacement = LogicalSide

/**
 * Cross-axis alignment of the panel against the trigger. `"center"` (default)
 * centres the panel on the trigger; `"start"` / `"end"` seat the panel's
 * matching edge on the trigger's matching edge — for `top`/`bottom`
 * placements these are logical (mirrored under `dir="rtl"`), for
 * `left`/`right` placements start = top, end = bottom.
 */
export type PopupAlign = Alignment

/** The `aria-haspopup` vocabulary a Popup trigger may advertise. */
export type PopupHasPopup = NonNullable<AriaAttributes["aria-haspopup"]>

interface PopupContextValue {
  readonly layer: PresentationLayer
  readonly isOpen: boolean
  readonly toggle: () => void
  readonly close: () => void
  readonly contentId: string
  readonly triggerRef: RefObject<HTMLElement | null>
  readonly panelRef: RefObject<HTMLDivElement | null>
  readonly placement: PopupPlacement
  readonly align: PopupAlign
  readonly hasPopup: PopupHasPopup
  readonly ariaLinkage: "disclosure" | "describedby" | "contextmenu"
  readonly anchorRef: RefObject<HTMLElement | null> | undefined
  readonly themeScheme: "light" | "dark" | "light dark" | undefined
}

const PopupContext = /* @__PURE__ */ createContext<PopupContextValue | null>(null)

// `useSyncExternalStore` args for the client-only portal guard (stable module
// singletons so the hook never re-subscribes). The store never changes, so
// `subscribe` returns a no-op teardown; the snapshots are the constant
// client/server booleans.
const subscribeNoop = (): (() => void) => () => {}
const getClientSnapshot = (): boolean => true
const getServerSnapshot = (): boolean => false

/** Read the Popup context, failing loudly when a part is used unwrapped. */
const usePopupContext = (part: string): PopupContextValue => {
  const ctx = useContext(PopupContext)
  if (ctx === null) throw new Error(`<Popup.${part}> must be rendered inside <Popup>`)
  return ctx
}

/** Props for the {@link Popup} root. */
export interface PopupProps {
  /** Controlled open state (switches Popup to controlled mode). */
  readonly open?: boolean
  /** Uncontrolled seed for the open state (default `false`). */
  readonly defaultOpen?: boolean
  /** Fires with the next open state on open, close, and every dismissal path. */
  readonly onOpenChange?: (open: boolean) => void
  /** Which side of the trigger the panel sits on. Defaults to `"bottom"`. */
  readonly placement?: PopupPlacement
  /**
   * Cross-axis alignment of the panel against the trigger (see
   * {@link PopupAlign}). Defaults to `"center"`.
   */
  readonly align?: PopupAlign
  /** The trigger's `aria-haspopup` value. Defaults to `"menu"`. */
  readonly hasPopup?: PopupHasPopup
  /**
   * How the trigger references the panel (WAI-ARIA):
   *
   * - `"disclosure"` (default) — the interactive-popup triad:
   *   `aria-haspopup` / `aria-expanded` / `aria-controls`.
   * - `"describedby"` — the Tooltip pattern: `aria-describedby` → panel id
   *   while open, and NONE of the disclosure triad (a tooltip is a
   *   description, not an operable popup).
   * - `"contextmenu"` — a named source group references its open menu with
   *   `aria-controls`, without button/disclosure attributes on arbitrary content.
   */
  readonly ariaLinkage?: "disclosure" | "describedby" | "contextmenu"
  /**
   * Geometry anchor override. The panel anchors to (and publishes the width
   * of) this element instead of the trigger — for a trigger seam that is an
   * inner element of a larger visual field (an editable field whose trigger is
   * the `<input>`, while the dropdown must seat against the whole field shell).
   */
  readonly anchorRef?: RefObject<HTMLElement | null>
  /** Exactly a `Popup.Trigger` and a `Popup.Content`. */
  readonly children: ReactNode
}

/**
 * The Popup root: owns the open-state triad, the trigger/panel refs, and the
 * dismiss machinery, exposing them to {@link PopupTrigger} and
 * {@link PopupContent} through context. Geometry lives in {@link PopupContent}
 * (the panel positions itself through the shared geometry layer).
 */
const PopupRoot = ({
  open,
  defaultOpen = false,
  onOpenChange,
  placement = "bottom",
  align = "center",
  hasPopup = "menu",
  ariaLinkage = "disclosure",
  anchorRef,
  children,
}: PopupProps): ReactElement => {
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Popup",
    propName: "open",
  })

  const ownerOpen = useContext(PresentationActivityContext)
  const isOpen = resolvedOpen && ownerOpen
  const contentId = useId()
  const triggerRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const layer = usePresentationLayer("popup", isOpen, panelRef, triggerRef)

  const theme = useThemeContext()
  const themeScheme = theme === null ? undefined : theme.type === "system" ? "light dark" : theme.type

  const close = useCallback((): void => setOpen(false), [setOpen])
  const toggle = useCallback((): void => setOpen((current) => !current), [setOpen])

  // While open: Escape (restore focus to trigger) + outside pointer-down close.
  // Scroll/resize reflow is owned by the geometry layer (autoUpdate) in Content.
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent): void => {
      // Escape belongs to the IME while a candidate is being composed.
      if (e.key !== "Escape" || e.isComposing || e.keyCode === 229 || e.defaultPrevented || !isFrontmostLayer(layer))
        return
      e.preventDefault()
      close()
      // Restore focus to the trigger ONLY when focus is currently within THIS
      // popup (its trigger or its panel). Every open popup carries this
      // document-level listener, so one Escape closes them all — an
      // unconditional restore would let the LAST popup steal focus to its own
      // trigger (observed with several defaultOpen tooltips on one page).
      const active = document.activeElement
      const withinThisPopup = active === null || active === document.body || layerContains(layer, active, true)
      if (withinThisPopup && canRestoreLayerFocus(layer)) triggerRef.current?.focus()
    }
    const onPointerDown = (e: PointerEvent): void => {
      const t = e.target as Node
      if (e.defaultPrevented || layerContains(layer, t, true)) return
      close()
    }
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
    }
  }, [isOpen, close, layer])

  const value: PopupContextValue = {
    layer,
    isOpen,
    toggle,
    close,
    contentId,
    triggerRef,
    panelRef,
    placement,
    align,
    hasPopup,
    ariaLinkage,
    anchorRef,
    themeScheme,
  }

  // The trigger/source remains visible when this popup is closed. Only the
  // portalled content owns this layer and its retained-exit activity scope.
  return <PopupContext.Provider value={value}>{children}</PopupContext.Provider>
}

/** Props for {@link PopupTrigger}. */
export interface PopupTriggerProps {
  /** The trigger content (or, with `asChild`, the single element to merge onto). */
  readonly children: ReactNode
  /** Merge the trigger props onto the child element instead of a `<button>`. */
  readonly asChild?: boolean
  /** Disable the trigger (no open on click). */
  readonly disabled?: boolean
  /** Class merged onto the trigger element. */
  readonly className?: string
  /**
   * Consumer click handler, chained BEFORE the built-in open/close toggle
   * (§6.3). Not called while `disabled`.
   */
  readonly onClick?: MouseEventHandler<HTMLElement>
  /**
   * Toggle the panel on click (default `true`). A hover/focus-driven surface
   * (Tooltip) disables this — its trigger's click activates the underlying
   * control, never the panel.
   */
  readonly toggleOnClick?: boolean
}

/**
 * The Popup trigger — a native `<button>` (or, with `asChild`, the consumer's
 * own element via Slot) wired with `aria-haspopup` / `aria-expanded` /
 * `aria-controls` and a click that toggles the panel.
 */
const PopupTrigger = ({
  children,
  asChild = false,
  disabled,
  className,
  onClick,
  toggleOnClick = true,
}: PopupTriggerProps): ReactElement => {
  const ctx = usePopupContext("Trigger")
  const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null)
  const mergedTriggerRef = useMergedRefs(ctx.triggerRef, setTriggerElement)
  // Own only this panel's description token. A consumer can replace its help
  // and error references while the popup is open; observing that one attribute
  // reapplies our token without restoring a stale whole-attribute snapshot.
  useLayoutEffect(() => {
    if (ctx.ariaLinkage !== "describedby" || !ctx.isOpen) return
    if (triggerElement === null) return
    return ownDescriptionToken(triggerElement, ctx.contentId)
  }, [ctx.ariaLinkage, ctx.isOpen, ctx.contentId, triggerElement])

  // ARIA linkage per the root's mode: the disclosure triad for operable
  // popups; `aria-describedby` (only while open, per APG) for tooltips.
  const ariaProps =
    ctx.ariaLinkage === "describedby"
      ? { "aria-describedby": ctx.isOpen ? ctx.contentId : undefined }
      : ctx.ariaLinkage === "contextmenu"
        ? { "aria-controls": ctx.isOpen ? ctx.contentId : undefined }
        : {
            "aria-haspopup": ctx.hasPopup,
            "aria-expanded": ctx.isOpen,
            "aria-controls": ctx.isOpen ? ctx.contentId : undefined,
          }
  const triggerProps = {
    ...ariaProps,
    "data-state": ctx.isOpen ? "open" : "closed",
    disabled,
    className: ["lq-popup-trigger", className].filter(Boolean).join(" "),
    onClick: (e: React.MouseEvent<HTMLElement>): void => {
      if (disabled) return
      onClick?.(e)
      if (toggleOnClick) ctx.toggle()
    },
  }
  if (asChild) {
    return (
      <Slot ref={mergedTriggerRef} {...triggerProps}>
        {children}
      </Slot>
    )
  }
  return (
    <button type="button" ref={mergedTriggerRef as Ref<HTMLButtonElement>} {...triggerProps}>
      {children}
    </button>
  )
}

/** Props for {@link PopupContent} — the floating glass panel. */
export interface PopupContentProps {
  /** The panel content. */
  readonly children: ReactNode
  /**
   * Consumer ref to the panel's semantic root — the portalled glass element
   * (`.lq-popup-content`, the node carrying `role`/`id`). Attached while the
   * panel is mounted (open, or exiting through the close animation); `null`
   * while closed (P0.B6).
   */
  readonly ref?: Ref<HTMLDivElement>
  /** ARIA role of the panel (e.g. `"menu"`); the consumer owns the semantics. */
  readonly role?: AriaRole
  /**
   * Dismiss on focus-loss (APG menu keyboard pattern): when focus leaves the
   * panel to a node outside it — Tab-out or a programmatic blur — close the
   * panel while preserving the outside focus target. Escape separately restores
   * the trigger. Opt-in (default `false`): ActionSheet and Popover enable it.
   */
  readonly closeOnFocusOut?: boolean
  /**
   * Move focus INTO the panel on open — the first focusable child, else the
   * panel itself (stamped `tabIndex={-1}`). A `closeOnFocusOut` surface whose
   * consumer does not place focus itself needs this, or the focus-loss
   * dismissal contract is unreachable (focus never enters the panel, so its
   * `focusout` never fires). Opt-in (default `false`): ActionSheet manages its
   * own focus targets; Popover enables it.
   */
  readonly focusOnOpen?: boolean
  /** Opt-in command-menu dismissal: return unclaimed focus and route Tab from the trigger. */
  readonly manageMenuFocus?: boolean
  /**
   * Vocabulary for the panel's `data-state` attribute. Defaults to
   * `open` / `closed`; Tooltip's spec vocabulary is `shown` / `hidden`.
   */
  readonly stateVocab?: { readonly open: string; readonly closed: string }
  /** Glass material of the panel (`frosted · regular · clear`). */
  readonly material?: GlassMaterial
  /** Per-surface glass perf budget. */
  readonly perf?: GlassPerf
  /** Class merged onto the glass panel. */
  readonly className?: string
  /** Accessible name when there is no visible labelling element. */
  readonly "aria-label"?: string
  /** Id of the element labelling the panel. */
  readonly "aria-labelledby"?: string
}

/** Paint a focused menu or listbox row above the glass without changing its layout. */
function MenuRowFocusRing({
  panelRef,
  rowRole,
}: {
  panelRef: RefObject<HTMLDivElement | null>
  rowRole: MenuRowAriaRole
}): ReactElement {
  const ringRef = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const panel = panelRef.current
    const ring = ringRef.current
    const port = panel?.querySelector<HTMLElement>(".lq-popup-content-inner")
    if (!panel || !ring || !port) return
    let row: HTMLElement | null = null
    let unobserve: (() => void) | undefined
    let frame = 0
    let rovingWithKeyboard = false

    function paint() {
      if (!row || !panel || !ring || !port) return
      const bounds = row.getBoundingClientRect()
      const clip = port.getBoundingClientRect()
      const left = Math.max(bounds.left, clip.left)
      const top = Math.max(bounds.top, clip.top)
      const width = Math.min(bounds.right, clip.right) - left
      const height = Math.min(bounds.bottom, clip.bottom) - top
      ring.hidden = width <= 0 || height <= 0
      if (ring.hidden) return
      // Match the native indicator, including custom tint, forced colors and modal stacking.
      const style = getComputedStyle(row)
      ring.style.setProperty("--lq-focus-ring-color", style.getPropertyValue("--lq-focus-ring-color"))
      Object.assign(ring.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: style.borderRadius,
        colorScheme: style.colorScheme,
        zIndex: getComputedStyle(panel).zIndex,
      })
      // The bloom transforms the panel independently of the viewport-fixed ring.
      if (panel.getAnimations?.().some((animation) => animation.playState === "running")) schedule()
    }

    function sync() {
      frame = 0
      const active = document.activeElement
      const next =
        active instanceof HTMLElement &&
        panel?.contains(active) &&
        active.matches(`.lq-menu-row[role="${rowRole}"]`) &&
        (rovingWithKeyboard || active.matches(":focus-visible"))
          ? active
          : null
      if (row !== next) {
        unobserve?.()
        row = next
        if (row && ring) {
          unobserve = autoUpdate(row, ring, paint, {
            elementResize: typeof ResizeObserver === "function",
            layoutShift: typeof IntersectionObserver === "function",
          })
        }
      }
      if (row) paint()
      else if (ring) ring.hidden = true
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync)
    }

    // Firefox can keep pointer modality when focus moves programmatically.
    // Roving keys still need a visible indicator for the newly focused row.
    function onInteraction(event: Event) {
      if (event.type === "pointerdown") rovingWithKeyboard = false
      if (
        event instanceof KeyboardEvent &&
        ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)
      )
        rovingWithKeyboard = true
      schedule()
    }
    const events = ["focusin", "focusout", "keydown", "pointerdown"] as const
    for (const event of events) panel.addEventListener(event, onInteraction)
    const changes = new MutationObserver(schedule)
    changes.observe(panel, { attributes: true, childList: true, subtree: true })
    sync()
    return () => {
      for (const event of events) panel.removeEventListener(event, onInteraction)
      changes.disconnect()
      unobserve?.()
      cancelAnimationFrame(frame)
    }
  }, [panelRef, rowRole])
  return <span ref={ringRef} className="lq-menu-focus-ring" aria-hidden="true" hidden />
}

/**
 * The Popup panel — a `GlassPrimitive` portalled to `<body>`, positioned
 * `fixed` at the geometry layer's resolved coordinates (stamped as
 * `--lq-popup-x`/`--lq-popup-y` plus inline `left`/`top`), with its enclosing
 * `<Theme>` scheme re-stamped so `light-dark()` resolves outside the theme
 * subtree. `data-placement` carries the RESOLVED physical side. Returns `null`
 * while closed.
 */
const PopupContent = ({
  children,
  ref: forwardedRef,
  role,
  closeOnFocusOut = false,
  focusOnOpen = false,
  manageMenuFocus = false,
  stateVocab = { open: "open", closed: "closed" },
  material,
  perf,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PopupContentProps): ReactElement | null => {
  const { layer, isOpen, close, contentId, triggerRef, panelRef, placement, align, anchorRef, themeScheme } =
    usePopupContext("Content")
  const lastPanelRef = useRef<HTMLDivElement | null>(null)
  const skipFocusReturn = useRef(false)
  const focusSessionOpen = useRef(false)
  const attachPanel = useCallback(
    (node: HTMLDivElement | null): void => {
      if (node !== null) lastPanelRef.current = node
      panelRef.current = node
      refreshPresentationLayers()
    },
    [panelRef],
  )
  const mergedPanelRef = useMergedRefs(attachPanel, forwardedRef)

  // Client-only portal (SSR safety): React's server renderer rejects portals.
  // `useSyncExternalStore` resolves to its server snapshot (`false`) during a
  // server render and its client snapshot (`true`) on the client — and, unlike a
  // mount effect, the client value is already `true` on the FIRST client commit,
  // so the panel still mounts in one pass (consumers focusing into it on open
  // are unaffected). On the server the panel renders nothing; the trigger
  // (rendered by `Popup.Trigger`) still carries the SSR `aria-expanded` marker.
  const isClient = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot)

  // Only an accepted close edge can restore focus. Run after all new layers
  // have committed and focused their content; never steal a caller's focus.
  useLayoutEffect(() => {
    const wasOpen = focusSessionOpen.current
    focusSessionOpen.current = isOpen
    if (isOpen) skipFocusReturn.current = false
    if (!manageMenuFocus || isOpen || !wasOpen || skipFocusReturn.current) return
    const panel = lastPanelRef.current
    const frame = requestAnimationFrame(() => {
      const trigger = triggerRef.current
      const active = document.activeElement
      if (!trigger?.isConnected || trigger.matches(":disabled") || trigger.closest("[inert]")) return
      if (!canRestoreLayerFocus(layer)) return
      if (active === document.body || active === null || panel?.contains(active)) trigger.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [manageMenuFocus, isOpen, triggerRef, layer])

  // A body portal's DOM position is unrelated to its invoking button. Route
  // ordinary Tab through the button's actual tab-order neighbours instead.
  useLayoutEffect(() => {
    if (!manageMenuFocus || !isOpen || !isClient) return
    const panel = panelRef.current
    if (panel === null) return
    const onTab = (event: KeyboardEvent): void => {
      if (event.key !== "Tab" || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
      if (!isFrontmostLayer(layer)) return
      const trigger = triggerRef.current
      if (!trigger?.isConnected) return
      let modal = layer.parent
      while (modal !== null && modal.kind !== "modal") modal = modal.parent
      const roots = modal?.root.current ? [modal.root.current, ...ownedLayerRoots(modal)] : [document.body]
      const candidates = [...new Set(roots.flatMap(focusableWithin))].filter((el) => !layerContains(layer, el))
      const index = candidates.indexOf(trigger)
      const nextIndex = index + (event.shiftKey ? -1 : 1)
      const destination =
        index < 0
          ? undefined
          : (candidates[nextIndex] ?? (modal ? candidates[event.shiftKey ? candidates.length - 1 : 0] : undefined))
      skipFocusReturn.current = true
      // Commit the close before native navigation sees a retained exit panel.
      // A controlled parent may refuse it; its open state is never overwritten.
      flushSync(close)
      // A refused Tab request must not suppress a later accepted command close.
      if (layer.active) skipFocusReturn.current = false
      const active = document.activeElement
      if (!canRestoreLayerFocus(layer) || (active !== document.body && active !== trigger && !panel.contains(active)))
        return
      if (destination?.isConnected) {
        event.preventDefault()
        destination.focus()
      } else {
        // At the document boundary, let the browser continue to its own chrome
        // from the trigger. A refused close must not re-enter the portal.
        trigger.focus()
        if (layer.active) event.preventDefault()
      }
    }
    panel.addEventListener("keydown", onTab)
    return () => panel.removeEventListener("keydown", onTab)
  }, [manageMenuFocus, isOpen, isClient, panelRef, triggerRef, layer, close])

  // A body portal no longer inherits its source's HTML/CSS direction. Observe
  // only the source's ancestry while open, so local dir/class/style changes
  // update both the visible panel and logical geometry without a new API.
  const [sourceDirection, setSourceDirection] = useState<"ltr" | "rtl">("ltr")
  useLayoutEffect(() => {
    if (!isOpen || !isClient) return
    const trigger = triggerRef.current
    if (trigger === null) return
    const sync = (): void => setSourceDirection(getComputedStyle(trigger).direction === "rtl" ? "rtl" : "ltr")
    sync()
    const observer = new MutationObserver(sync)
    for (let node: Element | null = trigger; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ["dir", "class", "style"] })
    }
    return () => observer.disconnect()
  }, [isOpen, isClient, triggerRef])

  // The requested side, with logical `start`/`end` resolved against the
  // document direction. This is the panel's data-placement until the geometry
  // layer reports the collision-resolved side.
  const requestedSide =
    placement === "start"
      ? sourceDirection === "rtl"
        ? "right"
        : "left"
      : placement === "end"
        ? sourceDirection === "rtl"
          ? "left"
          : "right"
        : resolveLogicalSide(placement, triggerRef.current)
  const [resolvedSide, setResolvedSide] = useState<PhysicalSide | null>(null)
  const side = resolvedSide ?? requestedSide

  // Keep the panel mounted through the close animation so the bloom can shrink
  // back INTO its placement edge. When `isOpen` flips false we flag `exiting`,
  // render `data-state="closed"` (the bloom-out keyframes), and drop the flag on
  // the panel's animationend — then the node unmounts. Under reduced-motion (or
  // SSR/jsdom, no `matchMedia`) there is no exit animation, so we never set the
  // flag and the node unmounts at once.
  //
  // The open→close transition is derived DURING render (the React "adjusting
  // state on prop change" pattern), NOT in a post-commit effect. A post-commit
  // effect would let the closing render commit `null` first (panel unmounts),
  // then remount it to play the exit — a painted flicker, and the remounted node
  // loses its stamped position, so it blooms out from the CSS default (screen
  // centre) instead of its anchor. Setting state during render makes React
  // re-render before commit, so the panel node stays mounted and anchored
  // straight through the close.
  const [exiting, setExiting] = useState(false)
  const [prevOpen, setPrevOpen] = useState(isOpen)
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen)
    // An open edge starts a fresh geometry pass: drop the previous open's
    // resolved side so the new pass starts from the requested placement.
    if (isOpen && resolvedSide !== null) setResolvedSide(null)
    const canAnimate =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setExiting(!isOpen && canAnimate)
  }

  // The exit animation finished — unmount. Guard on the panel itself (child
  // animations bubble here too) and on the closed state (the enter animation's
  // animationend fires while still open).
  const onAnimationEnd = (e: AnimationEvent<HTMLElement>): void => {
    if (e.target === panelRef.current && !isOpen) setExiting(false)
  }

  // Exit-hold safety valve: the hold assumes the closed render actually
  // starts an exit animation (the `data-state="closed"` bloom-out). A custom
  // `stateVocab` (Tooltip's `hidden`) matches no such keyframes, so
  // `animationend` never fires and the node would stay mounted forever.
  // After the closing commit, if no animation is running on the panel,
  // unmount immediately.
  // biome-ignore lint/correctness/useExhaustiveDependencies: panelRef.current is read post-commit by design — the ref identity is stable and the effect must re-run on the exiting/isOpen transitions only.
  useEffect(() => {
    if (!exiting || isOpen) return
    const panel = panelRef.current
    /* v8 ignore start -- defensive: the exit-hold exists precisely to keep the panel mounted (ref attached) through the close; a null ref here would mean the hold already failed */
    if (panel === null) {
      setExiting(false)
      return
    }
    /* v8 ignore stop -- end of the defensive null-ref guard (unreachable while the exit-hold keeps the panel mounted) */
    // Without the Web Animations API (jsdom) keep the hold — the unit tier
    // drives `animationend` itself; a real engine always has getAnimations.
    if (typeof panel.getAnimations !== "function") return
    if (panel.getAnimations({ subtree: true }).length === 0) setExiting(false)
  }, [exiting, isOpen])

  // While open: anchor the panel to the trigger through the shared geometry
  // layer. Every pass stamps the resolved coordinates + available size on the
  // panel via the DOM API (the ADR-0003 carve-out: runtime viewport
  // coordinates have no token form) and records the resolved side for
  // data-placement. Inline `left`/`top` carry the same resolved coordinates;
  // inline `transform: none` retires the CSS anchor-translate (the resolved
  // coordinates are already the panel's final top-left). autoUpdate keeps the
  // geometry current across scroll / resize / element resize. The client gate
  // is a lifecycle dependency: hydration attaches this portal after the first commit.
  // biome-ignore lint/correctness/useExhaustiveDependencies: direction changes also refresh logical alignment when the physical placement side stays unchanged.
  useLayoutEffect(() => {
    if (!isOpen || !isClient) return
    // Geometry anchor: the explicit override (a wider field shell around an
    // inner trigger seam) or the trigger itself.
    const anchor = anchorRef?.current ?? triggerRef.current
    const panel = panelRef.current
    if (anchor === null || panel === null) return
    return observeAnchoredPosition(anchor, panel, {
      side: requestedSide,
      align,
      onPosition: ({ x, y, side: nextSide, availableWidth, availableHeight }) => {
        panel.style.setProperty("--lq-popup-x", `${x}px`)
        panel.style.setProperty("--lq-popup-y", `${y}px`)
        panel.style.setProperty("--lq-popup-available-width", `${availableWidth}px`)
        panel.style.setProperty("--lq-popup-available-height", `${availableHeight}px`)
        // The measured trigger (anchor) width, published so a width-matching
        // panel (e.g. a suggestions listbox that must be at least the field width,
        // not content-shrunk) can seat itself via a min-inline-size that reads
        // the stamped anchor-width var. A runtime viewport measurement has no
        // token form (the ADR-0003 carve-out), so it rides the DOM API here
        // beside the other stamped geometry vars.
        panel.style.setProperty("--lq-popup-anchor-width", `${anchor.getBoundingClientRect().width}px`)
        panel.style.setProperty("left", `${x}px`)
        panel.style.setProperty("top", `${y}px`)
        panel.style.setProperty("transform", "none")
        setResolvedSide(nextSide)
      },
    })
  }, [isOpen, isClient, requestedSide, align, triggerRef, panelRef, anchorRef, sourceDirection])

  // Stamp the enclosing color-scheme via the DOM API (not a JSX style prop) so
  // the ADR-0003 carve-out holds. `isOpen` is a dependency because the panel
  // node REMOUNTS on every reopen (return null while closed), so the new node
  // must be re-stamped deterministically — mirrors Overlay.
  // biome-ignore lint/correctness/useExhaustiveDependencies: isOpen re-runs the stamp when the portal panel remounts on reopen.
  useLayoutEffect(() => {
    if (!isClient) return
    const el = panelRef.current
    if (el === null) return
    if (themeScheme !== undefined) el.style.setProperty("color-scheme", themeScheme)
    else el.style.removeProperty("color-scheme")
  }, [panelRef, themeScheme, isOpen, isClient])

  // Optional focus-loss dismissal (APG menu pattern): while open, a focusout
  // whose next focus target lies outside the panel (and is not the trigger)
  // closes the panel while preserving that target — the keyboard
  // dismissal path beside Escape and outside-pointerdown. The listener rides on
  // the panel (focusout bubbles), so it tears down on close (isOpen → false) and
  // on unmount; a focus move between rows keeps its relatedTarget inside the
  // panel and is ignored.
  useLayoutEffect(() => {
    if (!isOpen || !isClient || !closeOnFocusOut) return
    const panelEl = panelRef.current
    if (panelEl === null) return
    let tabCheck: ReturnType<typeof setTimeout> | undefined
    const cancelTabCheck = (): void => {
      if (tabCheck !== undefined) clearTimeout(tabCheck)
      tabCheck = undefined
    }
    const onTab = (event: KeyboardEvent): void => {
      if (event.key !== "Tab") return
      cancelTabCheck()
      // Wait for native Tab navigation and any React preventDefault handler.
      // A null focusout target can mean Tab crossed the browser boundary;
      // without Tab intent it remains an incidental blur, not a dismissal.
      tabCheck = setTimeout(() => {
        tabCheck = undefined
        if (event.defaultPrevented) return
        // A menu has one roving Tab stop: Tab itself leaves that menu.
        // Firefox can retain activeElement at the browser boundary without
        // dispatching focusout, so a focus snapshot alone is insufficient.
        if (role === "menu" || !document.hasFocus() || !layerContains(layer, document.activeElement)) close()
      }, 0)
    }
    const onFocusOut = (e: FocusEvent): void => {
      const next = e.relatedTarget as Node | null
      // Focus moved nowhere (window blur, pointer on a scrim): outside-
      // pointerdown owns the tap case, so an incidental blur must not close.
      if (next === null) return
      // Still inside the menu, or landing back on the trigger — not a dismissal.
      if (layerContains(layer, next, true)) return
      cancelTabCheck()
      close()
      // Let the in-flight focus move finish naturally. Escape owns the
      // separate return-to-trigger path; non-modal Tab-out must not steal focus.
    }
    panelEl.addEventListener("keydown", onTab)
    panelEl.addEventListener("focusout", onFocusOut)
    return () => {
      cancelTabCheck()
      panelEl.removeEventListener("keydown", onTab)
      panelEl.removeEventListener("focusout", onFocusOut)
    }
  }, [isOpen, isClient, closeOnFocusOut, panelRef, close, layer, role])

  // Focus ENTRY (opt-in, `focusOnOpen`): a panel that closes on focus-out must
  // first RECEIVE focus, or the dismissal contract is unreachable — focus stays
  // on the trigger, Tab moves through the page, and the panel's focusout never
  // fires (the real-engine gap behind the Popover Tab-out e2e). On open, move
  // focus to the first focusable child, falling back to the panel itself
  // (tabIndex −1 below). Guarded so a consumer that has already placed focus
  // inside the panel keeps its own choice — child effects run before this
  // parent's.
  useEffect(() => {
    if (!isOpen || !isClient || !focusOnOpen) return
    const panelEl = panelRef.current
    if (panelEl === null) return
    if (panelEl.contains(document.activeElement)) return
    for (const candidate of focusableWithin(panelEl)) {
      candidate.focus()
      if (panelEl.contains(document.activeElement)) return
    }
    panelEl.focus()
  }, [isOpen, isClient, focusOnOpen, panelRef])

  // Nothing to render while closed, or during a server render (no portal there).
  if ((!isOpen && !exiting) || !isClient) return null

  const panel = (
    <GlassPrimitive
      ref={mergedPanelRef}
      id={contentId}
      role={role}
      dir={sourceDirection}
      data-state={isOpen ? stateVocab.open : stateVocab.closed}
      inert={!isOpen}
      aria-hidden={!isOpen || undefined}
      onClickCapture={(event) => {
        if (!isOpen) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      onKeyDownCapture={(event) => {
        if (!isOpen) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      data-placement={side}
      data-align={align}
      material={material}
      perf={perf}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      // Focus-entry fallback target: a focusOnOpen panel with no focusable
      // children receives focus itself (see the entry effect above).
      tabIndex={focusOnOpen ? -1 : undefined}
      className={["lq-popup-content", className].filter(Boolean).join(" ")}
      onAnimationEnd={onAnimationEnd}
    >
      <div className="lq-popup-content-inner">
        <PresentationActivityContext.Provider value={isOpen}>
          <PresentationLayerContext.Provider value={layer}>{children}</PresentationLayerContext.Provider>
        </PresentationActivityContext.Provider>
      </div>
    </GlassPrimitive>
  )

  const surface = (
    <>
      {panel}
      {isOpen && (role === "menu" || role === "listbox") && (
        <MenuRowFocusRing panelRef={panelRef} rowRole={role === "menu" ? "menuitem" : "option"} />
      )}
    </>
  )
  return typeof document !== "undefined" ? createPortal(surface, document.body) : surface
}

/**
 * The anchored-popover primitive. Compose {@link PopupTrigger} and
 * {@link PopupContent} inside it. See {@link PopupProps}.
 */
export const Popup = /* @__PURE__ */ Object.assign(PopupRoot, {
  Trigger: PopupTrigger,
  Content: PopupContent,
})
