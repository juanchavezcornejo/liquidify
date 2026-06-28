"use client"

/**
 * Overlay — the shared modal-presentation scaffold of the `@liquidify/react`
 * package (LQ-721).
 *
 * The foundation centered-modal surfaces (Alert, and future dialogs) build on:
 * a portalled full-screen **scrim** with a single child **centered**
 * vertically + horizontally, dismissable with `Escape` or a scrim tap, with a
 * modal focus trap that returns focus to the invoking element on close (the
 * WAI-ARIA dialog-modal contract).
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
import { type ReactElement, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import "../styles.css"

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

  /** The single element centered inside the scrim — the modal content. */
  readonly children: ReactNode

  /** Accessible name for the dialog when there is no visible labelling title. */
  readonly "aria-label"?: string

  /** Id of the element that labels the dialog (e.g. the Alert title). */
  readonly "aria-labelledby"?: string

  /** Id of the element that describes the dialog (e.g. the Alert message). */
  readonly "aria-describedby"?: string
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
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
}: OverlayProps): ReactElement | null => {
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const resolvedOpen = isControlled ? open : internalOpen

  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // The element focus returns to on close (APG dialog "focus returns to invoker").
  const restoreRef = useRef<HTMLElement | null>(null)

  // The enclosing <Theme>'s scheme, re-stamped on the portalled root so the
  // scrim's light-dark() colour resolves outside the <Theme> DOM subtree.
  const theme = useThemeContext()
  const themeScheme = theme === null ? undefined : theme.type === "system" ? "light dark" : theme.type

  const setOpen = useCallback(
    (next: boolean): void => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  // On open: remember the active element, then move focus into the panel (its
  // first focusable, else the panel itself). On close: restore focus to the
  // remembered invoker (effect cleanup).
  useEffect(() => {
    if (!resolvedOpen) return
    restoreRef.current = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    if (panel === null) return
    const focusables = focusableWithin(panel)
    ;(focusables[0] ?? panel).focus()
    return () => {
      restoreRef.current?.focus?.()
    }
  }, [resolvedOpen])

  // Make the rest of the page inert while the modal is open — the robust
  // complement to aria-modal (whose AT/browser support is incomplete). Mark
  // every top-level <body> child except the portal root `inert` + `aria-hidden`,
  // and restore on close so a screen-reader virtual cursor / find-in-page cannot
  // reach the background (APG dialog-modal "hide others", as Radix/React-Aria do).
  useEffect(() => {
    if (!resolvedOpen) return
    const root = rootRef.current
    if (root === null) return
    const backgrounds = (Array.from(document.body.children) as HTMLElement[]).filter((el) => el !== root)
    for (const el of backgrounds) {
      el.setAttribute("inert", "")
      el.setAttribute("aria-hidden", "true")
    }
    return () => {
      for (const el of backgrounds) {
        el.removeAttribute("inert")
        el.removeAttribute("aria-hidden")
      }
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

  // Re-stamp color-scheme on the portalled root (DOM API, not JSX style, so the
  // ADR-0003 carve-out holds — no raw value, just the enclosing scheme).
  // biome-ignore lint/correctness/useExhaustiveDependencies: resolvedOpen re-runs the stamp when the portal root remounts on reopen.
  useLayoutEffect(() => {
    const el = rootRef.current
    if (el === null) return
    if (themeScheme !== undefined) el.style.setProperty("color-scheme", themeScheme)
    else el.style.removeProperty("color-scheme")
  }, [themeScheme, resolvedOpen])

  if (!resolvedOpen) return null

  const node = (
    <div ref={rootRef} className={["lq-overlay", className].filter(Boolean).join(" ")} data-state="open">
      <div className="lq-overlay-scrim" aria-hidden="true" />
      <div
        ref={panelRef}
        className="lq-overlay-panel"
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  )

  return typeof document !== "undefined" ? createPortal(node, document.body) : node
}
