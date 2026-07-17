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
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { createPortal } from "react-dom"
import { hideOthers } from "./hide-others"

/** Tab-stop selector for the modal focus trap (visible, enabled focusables). */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** All focusable descendants of `root`, in DOM order. */
const focusableWithin = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))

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
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const resolvedOpen = isControlled ? open : internalOpen

  // Keep the portal alive through the close animation. When `open` flips false we
  // flag `exiting`, render `data-state="closed"` (the exit keyframes), and drop
  // the flag on the panel's animationend — then the node unmounts. Under
  // reduced-motion there is no exit animation (animation:none), so we never set
  // the flag and the node unmounts at once (no animationend would ever fire).
  const [exiting, setExiting] = useState(false)
  const wasOpen = useRef(resolvedOpen)
  useEffect(() => {
    // No exit animation to await when the environment can't run one (no
    // `matchMedia`: SSR/jsdom) or the user prefers reduced motion — unmount at
    // once. Otherwise flag the exit so `data-state="closed"` plays and the
    // panel's animationend drives the unmount.
    const canAnimate =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (wasOpen.current && !resolvedOpen && canAnimate) setExiting(true)
    if (resolvedOpen) setExiting(false)
    wasOpen.current = resolvedOpen
  }, [resolvedOpen])

  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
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

  // Stamp the scheme through a CALLBACK REF, not an effect. On close the portal
  // renders `null` for one commit (resolvedOpen=false, exiting not yet flagged)
  // then remounts a FRESH root node for the exit animation — but `themeScheme`
  // and `resolvedOpen` are unchanged across that remount, so a deps-keyed effect
  // would NOT re-run and the new node would lose its `color-scheme`, falling back
  // to the document's `light dark` (→ OS/dark). A callback ref fires on every
  // node attach (incl. the remount) and re-fires when `themeScheme` changes
  // (useCallback identity), so the stamp always lands. DOM API, not JSX `style`,
  // keeps the ADR-0003 carve-out (two keywords, no length/colour literal).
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

  // Focus management + background isolation share ONE effect because their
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
  useEffect(() => {
    if (!resolvedOpen) return
    restoreRef.current = document.activeElement as HTMLElement | null
    const root = rootRef.current
    const release = root === null ? undefined : hideOthers(root)
    const panel = panelRef.current
    if (panel !== null) {
      const focusables = focusableWithin(panel)
      ;(focusables[0] ?? panel).focus()
    }
    return () => {
      release?.()
      restoreRef.current?.focus?.()
    }
  }, [resolvedOpen])

  // Outside dismissal: a document pointer-down whose target is outside the
  // panel closes (the scrim is the visible affordance, but the listener lives
  // on document so the panel is the only protected region — mirrors Picker).
  useEffect(() => {
    if (!resolvedOpen) return
    const onPointerDown = (e: PointerEvent): void => {
      if (!dismissible) return
      const panel = panelRef.current
      if (panel?.contains(e.target as Node)) return
      setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [resolvedOpen, dismissible, setOpen])

  // Modal keyboard contract on document — focus is trapped inside the panel, so
  // document catches every keydown: Escape dismisses (when dismissible); Tab is
  // trapped, wrapping at the ring edges and staying on the panel when the ring
  // is empty.
  useEffect(() => {
    if (!resolvedOpen) return
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        e.preventDefault()
        if (dismissible) setOpen(false)
        return
      }
      if (e.key !== "Tab") return
      const panel = panelRef.current
      if (panel === null) return
      const f = focusableWithin(panel)
      const first = f[0]
      if (first === undefined) {
        // Empty ring — keep focus pinned on the panel.
        e.preventDefault()
        return
      }
      const last = f[f.length - 1] ?? first
      const active = document.activeElement
      if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [resolvedOpen, dismissible, setOpen])

  // The exit animation finished — unmount. Guard on the panel itself (child
  // animations bubble here too) and on the closed state (the enter animation's
  // animationend fires while still open).
  const onPanelAnimationEnd = (e: AnimationEvent<HTMLDivElement>): void => {
    if (e.target === panelRef.current && !resolvedOpen) setExiting(false)
  }

  if (!resolvedOpen && !exiting) return null

  const node = (
    <div
      ref={setRoot}
      className={["lq-overlay", className].filter(Boolean).join(" ")}
      data-state={resolvedOpen ? "open" : "closed"}
    >
      <div className="lq-overlay-scrim" aria-hidden="true" />
      {/* Semantics-free focus/trap region. The dialog contract lives on the
          composed <Modal> card centered inside; this host only anchors the
          focus trap and the outside-pointerdown protection. */}
      <div ref={panelRef} className="lq-overlay-panel" tabIndex={-1} onAnimationEnd={onPanelAnimationEnd}>
        {children}
      </div>
    </div>
  )

  return !isServer && typeof document !== "undefined" ? createPortal(node, document.body) : node
}
