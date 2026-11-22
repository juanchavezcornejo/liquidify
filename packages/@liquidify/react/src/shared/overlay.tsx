"use client"

/**
 * Overlay — the shared modal-presentation scaffold of the `@liquidify/react`
 * package (LQ-721).
 *
 * The foundation centered-modal surfaces (Alert, and future dialogs) build on:
 * a portalled full-screen **scrim** with a single child **centered**
 * vertically + horizontally, dismissable with `Escape` or a scrim tap, with a
 * modal focus trap that returns focus to the invoking element on close.
 *
 * Overlay owns *presentation + behaviour* only. The WAI-ARIA dialog-modal
 * contract (`role="dialog"`, `aria-modal`, `aria-labelledby`/`describedby`)
 * lives on the composed {@link Modal} card centered inside — Overlay's panel is
 * a semantics-free focus/trap host.
 *
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — a shared internal primitive,
 * like Thumb / Track / PressableSurface. It is composed by public components,
 * never exported from the package barrel.
 *
 * @remarks
 * - **Scrim colour** is `light-dark()`-driven (tokens-only, ADR-0003): a
 *   near-black ink at `--lq-overlay-scrim-opacity` in light, near-white in dark
 *   — the "black dim in light, white dim in dark" brief. Because the panel is
 *   portalled to `<body>` it leaves the `<Theme>` DOM subtree, so the enclosing
 *   `<Theme>`'s `color-scheme` is re-stamped on the portalled root (exactly as
 *   Picker does) so `light-dark()` resolves correctly.
 * - **Controlled triad** (ADR-0015): `open` / `defaultOpen` / `onOpenChange`.
 *   This is a *presentation* triad (open/closed), NOT a value-bearing
 *   `value`/`checked` axis, so the consuming component is not "value-bearing"
 *   for `controlled_props`.
 * - Glass material lives on the centered child (the consumer's card), never on
 *   the scrim — mirrors Toggle's "glass on the moving element only" rule.
 *
 * @example
 * ```tsx
 * <Overlay open={open} onOpenChange={setOpen} aria-labelledby={titleId}>
 *   <AlertCard />
 * </Overlay>
 * ```
 */
import { useThemeContext } from "@liquidify/glass"
import {
  type AnimationEvent,
  type Context,
  createContext,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { createPortal } from "react-dom"
import { hideOthers } from "./hide-others"
import {
  isFrontmostLayer,
  isFrontmostModal,
  ownedLayerRoots,
  PresentationActivityContext,
  PresentationLayerContext,
  usePresentationLayer,
} from "./presentation-layer"

// Share nesting depth across independently bundled component subpaths.
const depthKey = Symbol.for("@liquidify/react/overlay-depth/v1")
const depthRegistry = globalThis as typeof globalThis & { [depthKey]?: Context<number> }
depthRegistry[depthKey] ??= createContext(0)
const OverlayDepthContext = depthRegistry[depthKey]

/** Tab-stop selector for the modal focus trap (visible, enabled focusables). */
const FOCUSABLE_SELECTOR =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, object, embed, audio[controls], video[controls], [contenteditable], [tabindex]'

/** Eligible tab stops in keyboard order, independent of browser tabbing preferences. */
const focusableWithin = (root: HTMLElement): HTMLElement[] => {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
    if (element.matches(":disabled") || element.closest('[inert], [hidden], [aria-hidden="true"]')) return false
    // Explicit negative tabindex always opts out. A few native tab stops expose
    // a negative default IDL value, so recognize their semantics separately.
    if (element.hasAttribute("tabindex") && element.tabIndex < 0) return false
    const editable = ["", "true", "plaintext-only"].includes(element.getAttribute("contenteditable") ?? "false")
    const editableParent = element.parentElement?.closest<HTMLElement>("[contenteditable]")
    const nestedEditable =
      editableParent &&
      ["", "true", "plaintext-only"].includes(editableParent.getAttribute("contenteditable") ?? "false")
    const summary =
      element.tagName === "SUMMARY" &&
      element.parentElement?.tagName === "DETAILS" &&
      element.parentElement.querySelector(":scope > summary") === element
    if (element.tagName === "SUMMARY" && !summary && !element.hasAttribute("tabindex")) return false
    const nativeHost = element.matches("iframe, object, embed, audio[controls], video[controls]")
    if (element.tabIndex < 0 && !summary && !nativeHost && !(editable && !nestedEditable)) return false
    if (editable && nestedEditable && !element.hasAttribute("tabindex")) return false
    for (let ancestor: HTMLElement | null = element; ancestor && ancestor !== root; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor)
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false
      if (ancestor.tagName === "DETAILS" && !ancestor.hasAttribute("open")) {
        const disclosure = ancestor.querySelector(":scope > summary")
        if (!disclosure?.contains(element)) return false
      }
    }
    return true
  })
  return candidates
    .filter((element) => {
      if (!(element instanceof HTMLInputElement) || element.type !== "radio" || !element.name) return true
      const group = candidates.filter(
        (candidate): candidate is HTMLInputElement =>
          candidate instanceof HTMLInputElement &&
          candidate.type === "radio" &&
          candidate.name === element.name &&
          candidate.form === element.form,
      )
      return element === (group.find((candidate) => candidate.checked) ?? group[0])
    })
    .sort((a, b) => {
      const aOrder = a.tabIndex > 0 ? a.tabIndex : Number.MAX_SAFE_INTEGER
      const bOrder = b.tabIndex > 0 ? b.tabIndex : Number.MAX_SAFE_INTEGER
      return aOrder - bOrder
    })
}

/** Props for {@link Overlay}. */
export interface OverlayProps {
  /**
   * Controlled open state. Passing it switches Overlay to controlled mode — the
   * rendered state reflects the prop and the consumer owns it.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state (default `false`). Ignored once `open`
   * is supplied.
   */
  readonly defaultOpen?: boolean

  /**
   * Fires with the next open state on every dismissal path (Escape, scrim tap)
   * and whenever the consumer flips the state. Always called in both modes.
   */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * Whether Escape and a scrim tap dismiss the overlay. Set `false` for a
   * blocking modal the consumer dismisses explicitly. Defaults to `true`.
   */
  readonly dismissible?: boolean

  /** Optional class merged onto the portalled overlay root. */
  readonly className?: string

  /**
   * The single element centered inside the scrim — the modal content, normally
   * a {@link Modal} card that carries the `role="dialog"` a11y contract.
   */
  readonly children: ReactNode
}

/**
 * The modal scaffold: a portalled scrim with one centered child. See
 * {@link OverlayProps}. Returns `null` while closed.
 */
export const Overlay = ({
  open,
  defaultOpen = false,
  onOpenChange,
  dismissible = true,
  className,
  children,
}: OverlayProps): ReactElement | null => {
  const depth = useContext(OverlayDepthContext)
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const ownerOpen = useContext(PresentationActivityContext)
  const resolvedOpen = (isControlled ? open : internalOpen) && ownerOpen

  // Keep the portal alive through the close animation. When `open` flips false we
  // flag `exiting`, render `data-state="closed"` (the exit keyframes), and drop
  // the flag on the panel's animationend — then the node unmounts. Under
  // reduced-motion there is no exit animation (animation:none), so we never set
  // the flag and the node unmounts at once (no animationend would ever fire).
  const [exiting, setExiting] = useState(false)
  const [wasOpen, setWasOpen] = useState(resolvedOpen)
  // Update before commit: an effect would unmount the portal for one commit
  // and then recreate it, flashing the surface and resetting child state.
  if (wasOpen !== resolvedOpen) {
    // No exit animation to await when the environment can't run one (no
    // `matchMedia`: SSR/jsdom) or the user prefers reduced motion — unmount at
    // once. Otherwise flag the exit so `data-state="closed"` plays and the
    // panel's animationend drives the unmount.
    const canAnimate =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setExiting(!resolvedOpen && canAnimate)
    setWasOpen(resolvedOpen)
  }

  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const layer = usePresentationLayer("modal", resolvedOpen, rootRef)
  // The element focus returns to on close (APG dialog "focus returns to invoker").
  const restoreRef = useRef<HTMLElement | null>(null)

  // SSR-safe portal gate. `createPortal` throws in the server renderer, so an
  // OPEN overlay rendered via `renderToString` (a modal presentation whose
  // open-state seed is `true`) must emit its content INLINE, not portalled.
  // `typeof document` alone is insufficient under jsdom, where `document` is
  // defined during `renderToString` too — so we detect the server render
  // proper: `useSyncExternalStore` returns the server snapshot (`true`) during
  // `renderToString` and the client snapshot (`false`, read synchronously on
  // the very first client render) everywhere else, leaving client behaviour —
  // and effect timing — unchanged.
  const isServer = useSyncExternalStore(
    () => () => {},
    () => false,
    () => true,
  )

  // The enclosing <Theme>'s scheme, re-stamped on the portalled root so the
  // scrim's + card's light-dark() colours resolve outside the <Theme> DOM
  // subtree (the portal lives at <body>, beyond Theme's `display:contents` wrap).
  const theme = useThemeContext()
  const themeScheme = theme === null ? undefined : theme.type === "system" ? "light dark" : theme.type

  // Stamp the scheme on attachment and whenever the enclosing theme changes.
  // DOM API, not JSX style, keeps the ADR-0003 runtime-variable carve-out.
  const setRoot = useCallback(
    (el: HTMLDivElement | null): void => {
      rootRef.current = el
      if (el === null) return
      if (themeScheme !== undefined) el.style.setProperty("color-scheme", themeScheme)
      else el.style.removeProperty("color-scheme")
    },
    [themeScheme],
  )

  const setOpen = useCallback(
    (next: boolean): void => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  // A child popup is a separate dismissal layer, while its portal remains
  // inside the owning modal's focus and isolation scope.
  const isTopLayer = useCallback((): boolean => isFrontmostModal(layer), [layer])

  // Capture the invoker in a layout effect before an initially-open child
  // popup enters focus in its passive effect. Focus management + isolation
  // share ONE effect because their
  // ordering is load-bearing in a real browser (jsdom treats `inert` as a bare
  // attribute, so only the nested_overlay_isolation browser gate sees it):
  //
  // - Open: capture the active element BEFORE hide-others stamps `inert` — a
  //   browser blurs a focused element the moment an ancestor turns inert, so
  //   stamping first would capture `<body>` and focus could never return.
  // - Close: release hide-others BEFORE restoring focus — an inert ancestor
  //   refuses `.focus()`, so restoring first would silently no-op.
  //
  // The isolation itself is the robust complement to aria-modal (whose
  // AT/browser support is incomplete). The reference-counted hide-others
  // manager stamps every top-level <body> child (never a live overlay's own
  // portal root) `inert` + `aria-hidden`, and restores the SNAPSHOTTED
  // pre-open state only when the final owner releases — so nested/stacked
  // overlays never undo each other and a child that was already inert/hidden
  // stays that way after close (audit P0.B5 / §16.10).
  useLayoutEffect(() => {
    if (!resolvedOpen) return
    restoreRef.current = document.activeElement as HTMLElement | null
    const root = rootRef.current
    const release = root === null ? undefined : hideOthers(root, layer)
    const panel = panelRef.current
    if (panel !== null && isFrontmostLayer(layer)) {
      const focusables = focusableWithin(panel)
      ;(focusables[0] ?? panel).focus()
    }
    return () => {
      release?.()
      restoreRef.current?.focus?.()
    }
  }, [resolvedOpen, layer])

  // Outside dismissal: a document pointer-down whose target is outside the
  // panel closes (the scrim is the visible affordance, but the listener lives
  // on document so the panel is the only protected region — mirrors Picker).
  useEffect(() => {
    if (!resolvedOpen) return
    const onPointerDown = (e: PointerEvent): void => {
      if (!dismissible || e.defaultPrevented || !isTopLayer()) return
      const panel = panelRef.current
      if (panel?.contains(e.target as Node) || ownedLayerRoots(layer).some((root) => root.contains(e.target as Node)))
        return
      setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [resolvedOpen, dismissible, setOpen, isTopLayer, layer])

  // Modal keyboard contract on document — focus is trapped inside the panel, so
  // document catches every keydown: Escape dismisses (when dismissible); Tab is
  // trapped, wrapping at the ring edges and staying on the panel when the ring
  // is empty.
  useEffect(() => {
    if (!resolvedOpen) return
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.defaultPrevented || !isTopLayer()) return
      if (e.key === "Escape") {
        if (!isFrontmostLayer(layer)) return
        e.preventDefault()
        if (dismissible) setOpen(false)
        return
      }
      if (e.key !== "Tab" || e.ctrlKey || e.metaKey || e.altKey) return
      const panel = panelRef.current
      if (panel === null) return
      const focusables = [panel, ...ownedLayerRoots(layer)].flatMap(focusableWithin)
      e.preventDefault()
      if (!focusables.length) {
        panel.focus()
        return
      }
      const activeIndex = focusables.indexOf(document.activeElement as HTMLElement)
      const nextIndex =
        activeIndex < 0
          ? e.shiftKey
            ? focusables.length - 1
            : 0
          : (activeIndex + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length
      // Advance explicitly: WebKit may skip native buttons/links according to
      // system keyboard preferences, even when neither ring edge is focused.
      for (let offset = 0; offset < focusables.length; offset++) {
        const index = (nextIndex + (e.shiftKey ? -offset : offset) + focusables.length) % focusables.length
        const candidate = focusables[index]
        candidate?.focus()
        if (candidate === document.activeElement || candidate?.contains(document.activeElement)) return
      }
      // An unloaded media/plugin host may not accept focus in this browser.
      panel.focus()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [resolvedOpen, dismissible, setOpen, isTopLayer, layer])

  // The exit animation finished — unmount. Guard on the panel itself (child
  // animations bubble here too) and on the closed state (the enter animation's
  // animationend fires while still open).
  const onPanelAnimationEnd = (e: AnimationEvent<HTMLDivElement>): void => {
    if (e.target === panelRef.current && !resolvedOpen) setExiting(false)
  }

  if (!resolvedOpen && !exiting) return null

  const node = (
    <PresentationActivityContext.Provider value={resolvedOpen}>
      <PresentationLayerContext.Provider value={layer}>
        <OverlayDepthContext.Provider value={depth + 1}>
          <div
            ref={setRoot}
            className={["lq-overlay", className].filter(Boolean).join(" ")}
            data-lq-overlay-depth={depth}
            data-state={resolvedOpen ? "open" : "closed"}
            inert={!resolvedOpen}
            aria-hidden={!resolvedOpen || undefined}
          >
            <div className="lq-overlay-scrim" aria-hidden="true" />
            {/* Semantics-free focus/trap region. The dialog contract lives on the
          composed <Modal> card centered inside; this host only anchors the
          focus trap and the outside-pointerdown protection. */}
            <div ref={panelRef} className="lq-overlay-panel" tabIndex={-1} onAnimationEnd={onPanelAnimationEnd}>
              {children}
            </div>
          </div>
        </OverlayDepthContext.Provider>
      </PresentationLayerContext.Provider>
    </PresentationActivityContext.Provider>
  )

  return !isServer && typeof document !== "undefined" ? createPortal(node, document.body) : node
}
