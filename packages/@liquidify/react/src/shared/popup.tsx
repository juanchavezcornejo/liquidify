"use client"

/**
 * Popup — the shared anchored-popover primitive of the `@liquidify/react`
 * package (LQ-726).
 *
 * A compound `Popup` / `Popup.Trigger` / `Popup.Content` that floats a glass
 * panel anchored to its trigger: ActionSheet (and future anchored surfaces)
 * build on it. The proven machinery is extracted from Picker's inline `menu`
 * presentation — portal to `<body>` (so no ancestor `overflow` clips it),
 * anchor-measure to the trigger, Escape + outside-pointerdown dismissal (focus
 * returns to the trigger on Escape), reflow on scroll/resize, a `color-scheme`
 * re-stamp across the portal, and ARIA `haspopup`/`expanded`/`controls` linkage
 * — plus an optional caret nub pointing at the anchor.
 *
 * **Named `Popup`, not `Popover`**, deliberately: a different `Popover`
 * component (with its own behaviour) ships later, so this reserves the name and
 * the `lq-popup-` CSS namespace. Lives at `src/shared/` (skips the five-file
 * `component_files` convention) and is never exported from the package barrel —
 * a building block, like Thumb / Track / Overlay.
 *
 * @remarks
 * - **Controlled triad** (ADR-0015): `open` / `defaultOpen` / `onOpenChange` —
 *   a *presentation* triad (open/closed), not a value-bearing axis.
 * - **Glass on the panel only** (`Popup.Content`), via `GlassPrimitive`; the
 *   trigger and caret carry no glass (mirrors Toggle's moving-element rule).
 * - The panel is portalled out of the `<Theme>` DOM subtree, so the enclosing
 *   scheme is re-stamped on it for `light-dark()` token resolution.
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
} from "react"
import { createPortal } from "react-dom"
import { Slot } from "../slot"
import "../styles.css"

/** Which side of the trigger the panel sits on (and the caret points from). */
export type PopupPlacement = "top" | "bottom" | "left" | "right"

/** The `aria-haspopup` vocabulary a Popup trigger may advertise. */
export type PopupHasPopup = NonNullable<AriaAttributes["aria-haspopup"]>

/** A measured anchor point (trigger horizontal centre, top/bottom edge). */
interface Anchor {
  readonly x: number
  readonly y: number
}

interface PopupContextValue {
  readonly isOpen: boolean
  readonly toggle: () => void
  readonly close: () => void
  readonly contentId: string
  readonly triggerRef: RefObject<HTMLElement | null>
  readonly panelRef: RefObject<HTMLDivElement | null>
  readonly placement: PopupPlacement
  readonly hasPopup: PopupHasPopup
  readonly anchor: Anchor | null
  readonly themeScheme: "light" | "dark" | "light dark" | undefined
}

const PopupContext = createContext<PopupContextValue | null>(null)

/** Read the Popup context, failing loudly when a part is used unwrapped. */
const usePopupContext = (part: string): PopupContextValue => {
  const ctx = useContext(PopupContext)
  if (ctx === null) throw new Error(`<Popup.${part}> must be rendered inside <Popup>`)
  return ctx
}

/**
 * The trigger anchor point for a placement — the trigger edge the panel's
 * matching edge seats on. Vertical placements (`top`/`bottom`) anchor the
 * horizontal centre of the trigger's top/bottom edge; horizontal placements
 * (`left`/`right`) anchor the vertical centre of the trigger's left/right edge.
 * The CSS (`data-placement`) then translates the panel off that point.
 */
const anchorFor = (r: DOMRect, placement: PopupPlacement): Anchor => {
  switch (placement) {
    case "top":
      return { x: r.left + r.width / 2, y: r.top }
    case "bottom":
      return { x: r.left + r.width / 2, y: r.bottom }
    case "left":
      return { x: r.left, y: r.top + r.height / 2 }
    case "right":
      return { x: r.right, y: r.top + r.height / 2 }
  }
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
  /** The trigger's `aria-haspopup` value. Defaults to `"menu"`. */
  readonly hasPopup?: PopupHasPopup
  /** Exactly a `Popup.Trigger` and a `Popup.Content`. */
  readonly children: ReactNode
}

/**
 * The Popup root: owns the open-state triad, the trigger/panel refs, the
 * anchor measurement, and the dismiss/reflow machinery, exposing them to
 * {@link PopupTrigger} and {@link PopupContent} through context.
 */
const PopupRoot = ({
  open,
  defaultOpen = false,
  onOpenChange,
  placement = "bottom",
  hasPopup = "menu",
  children,
}: PopupProps): ReactElement => {
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isOpen = isControlled ? open : internalOpen

  const contentId = useId()
  const triggerRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [anchor, setAnchor] = useState<Anchor | null>(null)

  const theme = useThemeContext()
  const themeScheme = theme === null ? undefined : theme.type === "system" ? "light dark" : theme.type

  const setOpen = useCallback(
    (next: boolean): void => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  const close = useCallback((): void => setOpen(false), [setOpen])
  const toggle = useCallback((): void => setOpen(!isOpen), [setOpen, isOpen])

  // Measure the trigger so the portalled panel can position `fixed` against it.
  const measure = useCallback((): void => {
    const r = triggerRef.current?.getBoundingClientRect()
    if (r !== undefined) setAnchor(anchorFor(r, placement))
  }, [placement])

  // Anchor the moment the panel opens (covers click-open and defaultOpen).
  useLayoutEffect(() => {
    if (isOpen) measure()
  }, [isOpen, measure])

  // While open: Escape (restore focus to trigger) + outside pointer-down close;
  // scroll/resize reflow keeps the portalled panel tracking the trigger.
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== "Escape") return
      e.preventDefault()
      close()
      triggerRef.current?.focus()
    }
    const onPointerDown = (e: PointerEvent): void => {
      const t = e.target as Node
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return
      close()
    }
    const onReflow = (): void => measure()
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("scroll", onReflow, true)
    window.addEventListener("resize", onReflow)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("scroll", onReflow, true)
      window.removeEventListener("resize", onReflow)
    }
  }, [isOpen, close, measure])

  const value: PopupContextValue = {
    isOpen,
    toggle,
    close,
    contentId,
    triggerRef,
    panelRef,
    placement,
    hasPopup,
    anchor,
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
}

/**
 * The Popup trigger — a native `<button>` (or, with `asChild`, the consumer's
 * own element via Slot) wired with `aria-haspopup` / `aria-expanded` /
 * `aria-controls` and a click that toggles the panel.
 */
const PopupTrigger = ({ children, asChild = false, disabled, className }: PopupTriggerProps): ReactElement => {
  const ctx = usePopupContext("Trigger")
  const triggerProps = {
    "aria-haspopup": ctx.hasPopup,
    "aria-expanded": ctx.isOpen,
    "aria-controls": ctx.isOpen ? ctx.contentId : undefined,
    "data-state": ctx.isOpen ? "open" : "closed",
    disabled,
    className: ["lq-popup-trigger", className].filter(Boolean).join(" "),
    onClick: (): void => {
      if (!disabled) ctx.toggle()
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
  /** ARIA role of the panel (e.g. `"menu"`); the consumer owns the semantics. */
  readonly role?: AriaRole
  /** Render a caret nub on the anchor edge pointing at the trigger. */
  readonly caret?: boolean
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
 * `fixed` at the measured anchor (via `--lq-popup-anchor-*` custom props), with
 * its enclosing `<Theme>` scheme re-stamped so `light-dark()` resolves outside
 * the theme subtree. Returns `null` while closed.
 */
const PopupContent = ({
  children,
  role,
  caret = false,
  material,
  perf,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PopupContentProps): ReactElement | null => {
  const { isOpen, contentId, panelRef, placement, anchor, themeScheme } = usePopupContext("Content")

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
  // loses its stamped `--lq-popup-anchor-*`, so it blooms out from the CSS
  // default (screen centre) instead of its anchor. Setting state during render
  // makes React re-render before commit, so the panel node stays mounted and
  // anchored straight through the close.
  const [exiting, setExiting] = useState(false)
  const [prevOpen, setPrevOpen] = useState(isOpen)
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen)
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

  // Stamp the runtime anchor coordinate + the enclosing color-scheme via the
  // DOM API (not a JSX style prop) so the ADR-0003 carve-out holds. `isOpen` is
  // a dependency because the panel node REMOUNTS on every reopen (return null
  // while closed), so the new node must be re-stamped deterministically rather
  // than relying on the anchor object's identity changing — mirrors Overlay.
  // biome-ignore lint/correctness/useExhaustiveDependencies: isOpen re-runs the stamp when the portal panel remounts on reopen.
  useLayoutEffect(() => {
    const el = panelRef.current
    if (el === null) return
    if (anchor !== null) {
      el.style.setProperty("--lq-popup-anchor-x", `${anchor.x}px`)
      el.style.setProperty("--lq-popup-anchor-y", `${anchor.y}px`)
    }
    if (themeScheme !== undefined) el.style.setProperty("color-scheme", themeScheme)
    else el.style.removeProperty("color-scheme")
  }, [panelRef, anchor, themeScheme, isOpen])

  if (!isOpen && !exiting) return null

  const panel = (
    <GlassPrimitive
      ref={panelRef}
      id={contentId}
      role={role}
      data-state={isOpen ? "open" : "closed"}
      data-placement={placement}
      material={material}
      perf={perf}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      className={["lq-popup-content", className].filter(Boolean).join(" ")}
      onAnimationEnd={onAnimationEnd}
    >
      {caret ? <span className="lq-popup-caret" aria-hidden="true" /> : null}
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
