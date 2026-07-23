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
 * linkage — plus an optional caret nub pointing at the anchor.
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
 *   trigger and caret carry no glass (mirrors Toggle's moving-element rule).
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
 *   wide as its anchor), and — with a caret —
 *   `--lq-popup-caret-x` / `--lq-popup-caret-y` (panel-relative px of the
 *   caret centre, so the nub keeps pointing at the trigger after a shift).
 *
 * @example
 * ```tsx
 * <Popup placement="top">
 *   <Popup.Trigger>Show actions</Popup.Trigger>
 *   <Popup.Content role="menu" caret>
 *     <button type="button">Take Photo</button>
 *   </Popup.Content>
 * </Popup>
 * ```
 */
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
import { createPortal } from "react-dom"
import { useMergedRefs } from "./merge-refs"
import {
  type Alignment,
  type LogicalSide,
  observeAnchoredPosition,
  type PhysicalSide,
  resolveLogicalSide,
} from "./positioning"
import { Slot } from "./slot"
import { useControllableState } from "./use-controllable-state"

/**
 * Which side of the trigger the panel sits on (and the caret points from).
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
  readonly isOpen: boolean
  readonly toggle: () => void
  readonly close: () => void
  readonly contentId: string
  readonly triggerRef: RefObject<HTMLElement | null>
  readonly panelRef: RefObject<HTMLDivElement | null>
  readonly placement: PopupPlacement
  readonly align: PopupAlign
  readonly hasPopup: PopupHasPopup
  readonly ariaLinkage: "disclosure" | "describedby"
  readonly anchorRef: RefObject<HTMLElement | null> | undefined
  readonly themeScheme: "light" | "dark" | "light dark" | undefined
}

const PopupContext = createContext<PopupContextValue | null>(null)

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
   */
  readonly ariaLinkage?: "disclosure" | "describedby"
  /**
   * Geometry anchor override. The panel anchors to (and publishes the width
   * of) this element instead of the trigger — for a trigger seam that is an
   * inner element of a larger visual field (Combobox: the trigger is the
   * `<input>`, the dropdown must seat against the whole field shell).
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
  const [isOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Popup",
    propName: "open",
  })

  const contentId = useId()
  const triggerRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  const theme = useThemeContext()
  const themeScheme = theme === null ? undefined : theme.type === "system" ? "light dark" : theme.type

  const close = useCallback((): void => setOpen(false), [setOpen])
  const toggle = useCallback((): void => setOpen((current) => !current), [setOpen])

  // While open: Escape (restore focus to trigger) + outside pointer-down close.
  // Scroll/resize reflow is owned by the geometry layer (autoUpdate) in Content.
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== "Escape") return
      e.preventDefault()
      close()
      // Restore focus to the trigger ONLY when focus is currently within THIS
      // popup (its trigger or its panel). Every open popup carries this
      // document-level listener, so one Escape closes them all — an
      // unconditional restore would let the LAST popup steal focus to its own
      // trigger (observed with several defaultOpen tooltips on one page).
      const active = document.activeElement
      const withinThisPopup =
        active === null ||
        active === document.body ||
        triggerRef.current?.contains(active) === true ||
        panelRef.current?.contains(active) === true
      if (withinThisPopup) triggerRef.current?.focus()
    }
    const onPointerDown = (e: PointerEvent): void => {
      const t = e.target as Node
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return
      close()
    }
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
    }
  }, [isOpen, close])

  const value: PopupContextValue = {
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
  // ARIA linkage per the root's mode: the disclosure triad for operable
  // popups; `aria-describedby` (only while open, per APG) for tooltips.
  const ariaProps =
    ctx.ariaLinkage === "describedby"
      ? { "aria-describedby": ctx.isOpen ? ctx.contentId : undefined }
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
      <Slot ref={ctx.triggerRef as Ref<HTMLElement>} {...triggerProps}>
        {children}
      </Slot>
    )
  }
  return (
    <button type="button" ref={ctx.triggerRef as Ref<HTMLButtonElement>} {...triggerProps}>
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
  /** Render a caret nub on the anchor edge pointing at the trigger. */
  readonly caret?: boolean
  /**
   * Dismiss on focus-loss (APG menu keyboard pattern): when focus leaves the
   * panel to a node outside it — Tab-out or a programmatic blur — close the
   * panel and restore focus to the trigger. The keyboard dismissal path beside
   * `Escape` and outside-pointerdown. Opt-in (default `false`): a menu surface
   * (ActionSheet) enables it; a hover/click popover that legitimately keeps
   * focus elsewhere leaves it off.
   */
  readonly closeOnFocusOut?: boolean
  /**
   * Move focus INTO the panel on open — the first focusable child, else the
   * panel itself (stamped `tabIndex={-1}`). A `closeOnFocusOut` surface whose
   * consumer does not place focus itself needs this, or the focus-loss
   * dismissal contract is unreachable (focus never enters the panel, so its
   * `focusout` never fires). Opt-in (default `false`): ActionSheet and
   * ColorPicker manage their own focus targets; Popover enables it.
   */
  readonly focusOnOpen?: boolean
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
  caret = false,
  closeOnFocusOut = false,
  focusOnOpen = false,
  stateVocab = { open: "open", closed: "closed" },
  material,
  perf,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PopupContentProps): ReactElement | null => {
  const { isOpen, close, contentId, triggerRef, panelRef, placement, align, anchorRef, themeScheme } =
    usePopupContext("Content")
  const mergedPanelRef = useMergedRefs(panelRef as Ref<HTMLDivElement>, forwardedRef)
  // The caret nub — handed to the geometry layer (arrow middleware) so the
  // stamped caret centre keeps pointing at the trigger after alignment/shift.
  const caretRef = useRef<HTMLSpanElement | null>(null)

  // Client-only portal (SSR safety): React's server renderer rejects portals.
  // `useSyncExternalStore` resolves to its server snapshot (`false`) during a
  // server render and its client snapshot (`true`) on the client — and, unlike a
  // mount effect, the client value is already `true` on the FIRST client commit,
  // so the panel still mounts in one pass (consumers focusing into it on open
  // are unaffected). On the server the panel renders nothing; the trigger
  // (rendered by `Popup.Trigger`) still carries the SSR `aria-expanded` marker.
  const isClient = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot)

  // The requested side, with logical `start`/`end` resolved against the
  // document direction. This is the panel's data-placement until the geometry
  // layer reports the collision-resolved side.
  const requestedSide = resolveLogicalSide(placement, triggerRef.current)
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
  // geometry current across scroll / resize / element resize.
  useLayoutEffect(() => {
    if (!isOpen) return
    // Geometry anchor: the explicit override (a wider field shell around an
    // inner trigger seam) or the trigger itself.
    const anchor = anchorRef?.current ?? triggerRef.current
    const panel = panelRef.current
    if (anchor === null || panel === null) return
    return observeAnchoredPosition(anchor, panel, {
      side: requestedSide,
      align,
      caret: caret ? caretRef.current : null,
      onPosition: ({ x, y, side: nextSide, availableWidth, availableHeight, caretX, caretY }) => {
        panel.style.setProperty("--lq-popup-x", `${x}px`)
        panel.style.setProperty("--lq-popup-y", `${y}px`)
        panel.style.setProperty("--lq-popup-available-width", `${availableWidth}px`)
        panel.style.setProperty("--lq-popup-available-height", `${availableHeight}px`)
        // The measured trigger (anchor) width, published so a width-matching
        // panel (e.g. a combobox listbox that must be at least the field width,
        // not content-shrunk) can seat itself via a min-inline-size that reads
        // the stamped anchor-width var. A runtime viewport measurement has no
        // token form (the ADR-0003 carve-out), so it rides the DOM API here
        // beside the other stamped geometry vars.
        panel.style.setProperty("--lq-popup-anchor-width", `${anchor.getBoundingClientRect().width}px`)
        // Caret centre on the cross axis (only one axis applies per side); the
        // CSS falls back to the panel's 50% centre when the vars are absent.
        if (caretX !== null) panel.style.setProperty("--lq-popup-caret-x", `${caretX}px`)
        else panel.style.removeProperty("--lq-popup-caret-x")
        if (caretY !== null) panel.style.setProperty("--lq-popup-caret-y", `${caretY}px`)
        else panel.style.removeProperty("--lq-popup-caret-y")
        panel.style.setProperty("left", `${x}px`)
        panel.style.setProperty("top", `${y}px`)
        panel.style.setProperty("transform", "none")
        setResolvedSide(nextSide)
      },
    })
  }, [isOpen, requestedSide, align, caret, triggerRef, panelRef, anchorRef])

  // Stamp the enclosing color-scheme via the DOM API (not a JSX style prop) so
  // the ADR-0003 carve-out holds. `isOpen` is a dependency because the panel
  // node REMOUNTS on every reopen (return null while closed), so the new node
  // must be re-stamped deterministically — mirrors Overlay.
  // biome-ignore lint/correctness/useExhaustiveDependencies: isOpen re-runs the stamp when the portal panel remounts on reopen.
  useLayoutEffect(() => {
    const el = panelRef.current
    if (el === null) return
    if (themeScheme !== undefined) el.style.setProperty("color-scheme", themeScheme)
    else el.style.removeProperty("color-scheme")
  }, [panelRef, themeScheme, isOpen])

  // Optional focus-loss dismissal (APG menu pattern): while open, a focusout
  // whose next focus target lies outside the panel (and is not the trigger)
  // closes the panel and restores focus to the trigger — the keyboard
  // dismissal path beside Escape and outside-pointerdown. The listener rides on
  // the panel (focusout bubbles), so it tears down on close (isOpen → false) and
  // on unmount; a focus move between rows keeps its relatedTarget inside the
  // panel and is ignored.
  useEffect(() => {
    if (!isOpen || !closeOnFocusOut) return
    const panelEl = panelRef.current
    if (panelEl === null) return
    // Restore focus to the trigger, guarded so a restore that lands after the
    // whole component unmounts (triggerRef cleared) is a safe no-op.
    const restoreFocus = (): void => triggerRef.current?.focus()
    const onFocusOut = (e: FocusEvent): void => {
      const next = e.relatedTarget as Node | null
      // Focus moved nowhere (window blur, pointer on a scrim): outside-
      // pointerdown owns the tap case, so an incidental blur must not close.
      if (next === null) return
      // Still inside the menu, or landing back on the trigger — not a dismissal.
      if (panelEl.contains(next) || triggerRef.current?.contains(next) === true) return
      close()
      // Restore focus to the trigger (spec mandate). The focusout fires MID
      // focus-change: a synchronous `focus()` here is clobbered when the
      // browser then commits the in-flight move to the tabbed-to element, so
      // the trigger never regains focus in a real engine. Re-assert on the
      // next frame — after the browser has settled focus on that element — so
      // our restore wins. The rAF is deliberately NOT cancelled on teardown:
      // `close()` unmounts this panel and tears this effect down, but the
      // restore must still fire (that IS the intended post-close behaviour).
      // The synchronous call keeps jsdom — which has no competing native focus
      // move and never runs the rAF — green.
      restoreFocus()
      requestAnimationFrame(restoreFocus)
    }
    panelEl.addEventListener("focusout", onFocusOut)
    return () => panelEl.removeEventListener("focusout", onFocusOut)
  }, [isOpen, closeOnFocusOut, panelRef, triggerRef, close])

  // Focus ENTRY (opt-in, `focusOnOpen`): a panel that closes on focus-out must
  // first RECEIVE focus, or the dismissal contract is unreachable — focus stays
  // on the trigger, Tab moves through the page, and the panel's focusout never
  // fires (the real-engine gap behind the Popover Tab-out e2e). On open, move
  // focus to the first focusable child, falling back to the panel itself
  // (tabIndex −1 below). Guarded so a consumer that has already placed focus
  // inside the panel keeps its own choice — child effects run before this
  // parent's.
  useEffect(() => {
    if (!isOpen || !focusOnOpen) return
    const panelEl = panelRef.current
    if (panelEl === null) return
    if (panelEl.contains(document.activeElement)) return
    const first = panelEl.querySelector<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    ;(first ?? panelEl).focus()
  }, [isOpen, focusOnOpen, panelRef])

  // Nothing to render while closed, or during a server render (no portal there).
  if ((!isOpen && !exiting) || !isClient) return null

  const panel = (
    <GlassPrimitive
      ref={mergedPanelRef}
      id={contentId}
      role={role}
      data-state={isOpen ? stateVocab.open : stateVocab.closed}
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
      {caret ? <span ref={caretRef} className="lq-popup-caret" aria-hidden="true" /> : null}
      <div className="lq-popup-content-inner">{children}</div>
    </GlassPrimitive>
  )

  return typeof document !== "undefined" ? createPortal(panel, document.body) : panel
}

/**
 * The anchored-popover primitive. Compose {@link PopupTrigger} and
 * {@link PopupContent} inside it. See {@link PopupProps}.
 */
export const Popup = Object.assign(PopupRoot, {
  Trigger: PopupTrigger,
  Content: PopupContent,
})
