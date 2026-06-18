"use client"

/**
 * Popover — the shared glass-surface overlay primitive for `@liquidify/react`.
 *
 * This primitive is the shared substrate that `Menu`, `Picker` (.menu style),
 * and `Pop-up Button` build on. It encapsulates portal rendering, glass
 * surface, dismiss mechanics (outside click / Escape), ARIA wiring
 * (aria-haspopup / aria-expanded / aria-controls), focus restore on close,
 * and the open/closed controlled triad (ADR-0015).
 *
 * The primitive is **role-agnostic**: the consumer (`Menu` / `Picker` /
 * `Pop-up Button`) picks the ARIA role of the content panel (`menu`,
 * `listbox`, etc.); the primitive wires only the trigger↔panel relationship.
 *
 * ## Compound API
 *
 * ```tsx
 * <Popover open={open} onOpenChange={setOpen}>
 *   <Popover.Trigger aria-label="Open menu">Menu</Popover.Trigger>
 *   <Popover.Content role="menu" aria-label="Actions">
 *     <button role="menuitem">Cut</button>
 *   </Popover.Content>
 * </Popover>
 * ```
 *
 * @remarks
 * - `<Popover.Content>` extends {@link PresentationalProps} — the ONLY base
 *   that may expose `material` / `perf` (ADR-0016/0023). The glass surface
 *   renders on the PANEL only, never on the trigger or scrim.
 * - Portal target: `document.body` (SSR-safe: only called after mount).
 * - Focus: trigger focus is saved on open and restored on close regardless of
 *   dismissal method (APG menu/listbox restore contract).
 * - `modal=true` adds `aria-modal` to the content panel.
 *
 * @see ADR-0015 — Controlled triad (open/defaultOpen/onOpenChange)
 * @see ADR-0016 — Component API surface (PresentationalProps for content)
 */

import { useGlass } from "@liquidify/glass"
import {
  createContext,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import type { PresentationalProps } from "../liquid-component-props"
import "../styles.css"

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface PopoverCtx {
  readonly open: boolean
  readonly setOpen: (next: boolean) => void
  readonly contentId: string
  readonly triggerRef: { current: HTMLButtonElement | null }
  readonly modal: boolean
}

const PopoverContext = createContext<PopoverCtx | null>(null)

function usePopoverContext(name: string): PopoverCtx {
  const ctx = useContext(PopoverContext)
  if (ctx === null) {
    throw new Error(`<Popover.${name}> must be used inside a <Popover>`)
  }
  return ctx
}

// ---------------------------------------------------------------------------
// Root props
// ---------------------------------------------------------------------------

/**
 * Props for the `<Popover>` root (the context provider + open-state owner).
 *
 * The root owns the controlled open/closed triad (ADR-0015): `open` /
 * `defaultOpen` / `onOpenChange`. It renders no DOM element of its own.
 */
export interface PopoverProps {
  /**
   * Controlled open state. Passing this switches Popover to controlled mode:
   * the rendered state always reflects this value and the consumer owns it
   * via {@link PopoverProps.onOpenChange}.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state (ignored once `open` is supplied).
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean

  /**
   * Fires with the next boolean whenever the popover opens or closes —
   * trigger click, outside click, or Escape. Always called in both controlled
   * and uncontrolled modes.
   */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * When `true`, the content panel renders with `aria-modal="true"`. The
   * scrim intercepts pointer events to dismiss; Tab does NOT wrap in the
   * current implementation (non-modal key contract for menus/listboxes).
   *
   * @defaultValue `false`
   */
  readonly modal?: boolean

  /** The `<Popover.Trigger>` + `<Popover.Content>` subtree. */
  readonly children: ReactNode
}

// ---------------------------------------------------------------------------
// Trigger props
// ---------------------------------------------------------------------------

/**
 * Props for `<Popover.Trigger>` — the toggle button that opens/closes the
 * popover panel. Renders a native `<button>` and inherits
 * `React.ButtonHTMLAttributes` for forwarded HTML props.
 */
export interface PopoverTriggerProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  /** Forwarded ref to the rendered `<button>` element. */
  readonly ref?: Ref<HTMLButtonElement>
  /**
   * ARIA `haspopup` type — tells assistive technology what kind of content
   * the trigger opens. Default `"true"` (generic popup).
   *
   * @defaultValue `"true"`
   */
  readonly "aria-haspopup"?: React.AriaAttributes["aria-haspopup"]
}

// ---------------------------------------------------------------------------
// Content props
// ---------------------------------------------------------------------------

/**
 * Props for `<Popover.Content>` — the portalled glass panel.
 *
 * Extends {@link PresentationalProps} (the ONLY base that may set `material` /
 * `perf`); the glass surface renders on this panel only (ADR-0016/0023). All
 * standard `div` attributes (including `role`, `aria-label`, etc.) are
 * forwarded through `React.HTMLAttributes<HTMLElement>`.
 */
export interface PopoverContentProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "className" | "ref">,
    PresentationalProps {}

// ---------------------------------------------------------------------------
// <Popover> root
// ---------------------------------------------------------------------------

/**
 * The `<Popover>` root — context provider + open-state owner.
 *
 * Renders no DOM element. Owns the open/closed controlled triad and the
 * `modal` flag; passes them to child `<Popover.Trigger>` and
 * `<Popover.Content>` via context.
 */
function PopoverRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  modal = false,
  children,
}: PopoverProps): ReactElement {
  const contentId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const isControlled = controlledOpen !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const open = isControlled ? (controlledOpen as boolean) : internalOpen

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  return (
    <PopoverContext.Provider
      value={{
        open,
        setOpen,
        contentId,
        triggerRef,
        modal,
      }}
    >
      {children}
    </PopoverContext.Provider>
  )
}

// ---------------------------------------------------------------------------
// <Popover.Trigger>
// ---------------------------------------------------------------------------

/**
 * `<Popover.Trigger>` — the native `<button>` that opens/closes the popover.
 *
 * Auto-wires `aria-expanded`, `aria-haspopup`, and `aria-controls` to the
 * content panel id managed by the root. Saves its own focus ref so the
 * content can restore focus on dismiss.
 */
function PopoverTrigger({
  ref: forwardedRef,
  children,
  disabled,
  "aria-haspopup": ariaHasPopup = "true",
  ...rest
}: PopoverTriggerProps): ReactElement {
  const { open, setOpen, contentId, triggerRef } = usePopoverContext("Trigger")

  const setRef = (node: HTMLButtonElement | null): void => {
    ;(triggerRef as { current: HTMLButtonElement | null }).current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef != null) {
      ;(forwardedRef as React.MutableRefObject<HTMLButtonElement | null>).current = node
    }
  }

  return (
    <button
      {...rest}
      ref={setRef}
      type="button"
      disabled={disabled}
      aria-expanded={open}
      aria-haspopup={ariaHasPopup}
      aria-controls={open ? contentId : undefined}
      className={["lq-popover-trigger", rest.className].filter(Boolean).join(" ")}
      onClick={() => {
        if (!disabled) setOpen(!open)
      }}
    >
      {children}
    </button>
  )
}

// ---------------------------------------------------------------------------
// <Popover.Content>
// ---------------------------------------------------------------------------

/**
 * `<Popover.Content>` — the portalled glass panel rendered when the popover
 * is open.
 *
 * The panel is portalled to `document.body` to escape overflow/stacking
 * contexts. It is rendered only when `open` is true. The glass surface is
 * applied via `useGlass`; the `material` and `perf` props are forwarded to
 * the engine (ADR-0016/0023 — `PresentationalProps` is the only base allowed
 * to expose these). A full-screen scrim behind the panel dismisses on
 * outside pointer-down. Focus is restored to the trigger on any dismiss.
 */
function PopoverContent({
  children,
  className,
  material,
  perf,
  ref: _ignoredRef,
  ...rest
}: PopoverContentProps): ReactElement | null {
  const { open, setOpen, contentId, triggerRef, modal } = usePopoverContext("Content")

  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material, perf })

  // Dismiss handler — closes the popover and restores focus to trigger
  const dismiss = useCallback(() => {
    setOpen(false)
    // Restore focus to the trigger after the close
    window.setTimeout(() => {
      triggerRef.current?.focus()
    }, 0)
  }, [setOpen, triggerRef])

  // Escape key — dismiss from anywhere in the document
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        e.preventDefault()
        dismiss()
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [open, dismiss])

  if (!open) return null

  const panel = (
    <>
      {/* Scrim — full-screen dismiss layer; pointer-down dismisses */}
      <div className="lq-popover-scrim" aria-hidden="true" onMouseDown={() => dismiss()} />
      {/* Glass panel — role is consumer-supplied via rest props (aria-modal
          is conditionally set; role must be passed by the consumer for full
          APG compliance, e.g. role="menu" / role="listbox" / role="dialog"). */}
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role is consumer-supplied at runtime via rest props; the primitive is role-agnostic per understand.md */}
      <div
        {...rest}
        {...glassAttrs}
        id={contentId}
        className={["lq-popover-content", glassClassName].filter(Boolean).join(" ")}
        aria-modal={modal ? "true" : undefined}
        tabIndex={-1}
      >
        {children}
      </div>
    </>
  )

  if (typeof document !== "undefined") {
    return createPortal(panel, document.body)
  }

  return panel
}

// ---------------------------------------------------------------------------
// Public export — compound component
// ---------------------------------------------------------------------------

/**
 * `<Popover>` — the shared glass overlay primitive.
 *
 * Compound component with three named sub-components:
 * - `<Popover.Trigger>` — the native `<button>` that opens/closes the panel
 * - `<Popover.Content>` — the portalled glass panel
 *
 * @example
 * ```tsx
 * <Popover onOpenChange={setOpen}>
 *   <Popover.Trigger aria-label="Open menu">Menu</Popover.Trigger>
 *   <Popover.Content role="menu">
 *     <button role="menuitem">Item</button>
 *   </Popover.Content>
 * </Popover>
 * ```
 */
export const Popover = Object.assign(PopoverRoot, {
  /**
   * The native `<button>` that opens / closes the popover. Auto-wires the
   * ARIA trigger contract (`aria-expanded`, `aria-haspopup`, `aria-controls`).
   */
  Trigger: PopoverTrigger,
  /**
   * The portalled glass panel rendered when the popover is open. Extends
   * {@link PresentationalProps}: set `material` / `perf` here, not on the
   * trigger or root.
   */
  Content: PopoverContent,
})
