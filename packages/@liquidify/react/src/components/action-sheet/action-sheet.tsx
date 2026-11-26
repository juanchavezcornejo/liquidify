"use client"

/**
 * ActionSheet — the anchored action menu of the `@liquidify/react` package
 * (LQ-729).
 *
 * The web analogue of SwiftUI
 * `.confirmationDialog(_:isPresented:titleVisibility:)`: a short list of actions
 * in a floating glass panel anchored to its trigger, the iPad
 * `.confirmationDialog` form. It composes the shared {@link Popup} primitive
 * (portal, anchoring, dismissal, ARIA) and owns an optional header (shown
 * only when `titleVisibility="visible"`) and the role-coded action rows. Unlike
 * {@link Alert} there is **no full-screen overlay** — the page stays visible and
 * the sheet dismisses on an outside tap, `Escape`, any action, **or focus
 * leaving the menu** (APG menu keyboard pattern).
 *
 * The panel reuses {@link Alert}'s / {@link Modal}'s look and feel — the same
 * frosted glass default, card padding, and tonal action pills — so an anchored
 * ActionSheet and a centered Alert read as one family; only the anchoring (no
 * scrim) differs.
 *
 * @remarks
 * Spec: LQ-729. The panel's surface is the Liquid Glass material rendered by
 * Popup's `GlassPrimitive` (glass is obligatory, ADR-0012/D3); ActionSheet
 * styles its content only — header + tonal action rows — never the glass layer.
 * `ActionSheetProps extends PresentationalProps<HTMLDivElement>` (ADR-0023,
 * charter §4) — ActionSheet is a presentational surface, so the consumer may
 * choose the panel's glass `material`, and the inherited `ref` is narrowed to
 * the concrete `Ref<HTMLDivElement>` (the `role="menu"` glass `<div>`). The base
 * is tint-free (P0.B6): ActionSheet's rows take the role palette, so there is no
 * `tint` axis to accept. The inherited `ref` targets the component's semantic
 * root — the portalled menu panel (Popup.Content's glass element, the node
 * carrying `role="menu"`); it is attached while the panel is mounted and `null`
 * while closed.
 *
 * Each row is keyed and roving/active-item reconciled by its consumer-supplied
 * stable `id` (audit §16.6 / §6.5 collection identity, via `shared/collection`),
 * never `role + label`; a duplicate `id` is a dev-mode error. Labels route
 * through the shared `TextLabel` guard (ADR-0028) at `weight="regular"` for
 * every role — `cancel` carries no weight emphasis; roles are distinguished by
 * label text, `data-role`, and (for `destructive`) colour. The header
 * `title`/`message` route through the same
 * guard and accept per-instance typography via `labelProps`/`messageProps`.
 *
 * The open state is a *presentation* triad
 * (`open`/`defaultOpen`/`onOpenChange`, ADR-0015), owned by the shared
 * `useControllableState` machine (§6.1) and forwarded to Popup as controlled;
 * it is NOT a value-bearing control. Geometry + colour resolve through
 * `var(--lq-*)` tokens via `data-*` selectors in `styles.css` (ADR-0003).
 *
 * @example
 * ```tsx
 * <ActionSheet
 *   aria-label="Photo actions"
 *   trigger={<Button>Show actions</Button>}
 *   actions={[
 *     { id: "take-photo", label: "Take Photo" },
 *     { id: "library", label: "Choose from Library" },
 *     { id: "delete", label: "Delete", role: "destructive", onClick: remove },
 *     { id: "cancel", label: "Cancel", role: "cancel" },
 *   ]}
 * />
 * ```
 */
import { type KeyboardEvent, type MouseEvent, type ReactElement, useEffect, useRef, useState } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { resolveActiveId, resolveCollection } from "../../shared/collection/collection"
import { edgeIndex, indexOf, type NavItem, stepIndex } from "../../shared/list-navigation"
import { Popup, type PopupPlacement } from "../../shared/popup"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"

export type { PresentationalProps } from "../../liquid-component-props"

/** The role of an action — drives its label colour + weight (ADR-0019). */
export type ActionSheetActionRole = "default" | "cancel" | "destructive"

/** When the header (title + message) is shown — the SwiftUI `titleVisibility`. */
export type ActionSheetTitleVisibility = "automatic" | "visible" | "hidden"

/**
 * Which side of the trigger the sheet sits on — a public alias of the internal
 * Popup placement, so consumers import a named type for the `placement` prop
 * (mirrors `PickerPlacement`).
 */
export type ActionSheetPlacement = PopupPlacement

/** One row in an {@link ActionSheet}. */
export interface ActionSheetAction {
  /**
   * Stable identity supplied by the consumer — the key rows are rendered and
   * roving/active-item reconciled by (audit §16.6 / §6.5), never `role + label`.
   * A duplicate `id` is a dev-mode error (first occurrence wins in production).
   */
  readonly id: string
  /** The visible row label (also its accessible name). */
  readonly label: string
  /** Semantic role: `default` (plain), `cancel` (dismiss), `destructive` (red). */
  readonly role?: ActionSheetActionRole
  /** Runs once with the native click event. preventDefault() cancels automatic dismissal. */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  /** Disable the row — dimmed, `aria-disabled`, skipped by roving focus, not activatable. */
  readonly disabled?: boolean
}

/** Props for {@link ActionSheet}. */
export interface ActionSheetProps extends PresentationalProps<HTMLDivElement> {
  /** Required localized name of the menu, independent of its optional visible title. Must not be blank. */
  readonly "aria-label": string

  /**
   * One interactive/focusable React element, merged via `Popup.Trigger asChild`.
   * Custom components must forward injected props and the DOM ref. Fragments,
   * text, arrays, and null are not supported.
   */
  readonly trigger: ReactElement

  /** The action rows, each carrying a stable `id` (keying + reconciliation identity). */
  readonly actions: readonly ActionSheetAction[]

  /** Optional title — shown in the header only when `titleVisibility="visible"`. */
  readonly title?: string

  /** Optional secondary message — shown beneath the title when the header is visible. */
  readonly message?: string

  /** Whether the title/message header shows. `visible` shows it; `automatic`/`hidden` omit it. */
  readonly titleVisibility?: ActionSheetTitleVisibility

  /** Which side of the trigger the panel sits on. Forwarded to Popup. Defaults to `"bottom"`. */
  readonly placement?: ActionSheetPlacement

  /** Controlled open state. Passing it switches ActionSheet to controlled mode. */
  readonly open?: boolean

  /** Uncontrolled seed for the open state (default `false`). */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every close path (action, Escape, outside tap, focus-loss). */
  readonly onOpenChange?: (open: boolean) => void

  /** Per-instance typography override spread last into the header `title` Text (ADR-0028). */
  readonly labelProps?: LabelProps

  /** Per-instance typography override spread last into the header `message` Text (ADR-0028). */
  readonly messageProps?: LabelProps
}

/**
 * The anchored action menu. See {@link ActionSheetProps}.
 */
export const ActionSheet = ({
  "aria-label": ariaLabel,
  trigger,
  actions,
  title,
  message,
  titleVisibility = "automatic",
  placement = "bottom",
  open,
  defaultOpen = false,
  onOpenChange,
  labelProps,
  messageProps,
  material,
  perf,
  className,
  ref,
}: ActionSheetProps): ReactElement => {
  const invalidLabel = useRef<unknown>(undefined)
  const reportedInvalidLabel = useRef(false)
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return
    if (typeof ariaLabel === "string" && ariaLabel.trim() !== "") {
      reportedInvalidLabel.current = false
      return
    }
    if (reportedInvalidLabel.current && Object.is(invalidLabel.current, ariaLabel)) return
    invalidLabel.current = ariaLabel
    reportedInvalidLabel.current = true
    const { error: reportInvalidLabel } = console
    reportInvalidLabel("ActionSheet: supply a nonblank `aria-label` for the menu, independently of its visible title.")
  }, [ariaLabel])

  // The open-state presentation triad, owned by the shared controllable-state
  // machine (§6.1) rather than a hand-rolled copy: mode resolves from `open`,
  // the same-value no-op policy and the dev mode-switch warning come for free,
  // and the resolved value is forwarded to Popup as controlled.
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "ActionSheet",
    propName: "open",
  })

  // Collection identity (§6.5): validate id-uniqueness (dev error on a
  // duplicate) and render the deduped list. Roving + reconciliation key off
  // `id`, never `role + label` or an array index.
  const resolvedActions = resolveCollection(actions, "ActionSheet")
  const nav: readonly NavItem[] = resolvedActions.map((a) => ({ value: a.id, disabled: a.disabled }))

  // APG menu keyboard model: roving DOM focus across the ENABLED rows, tracked
  // by the active row's `id`. The panel is portalled, so it is queried through
  // the actions-container ref rather than threading a panel ref out of Popup.
  const actionsRef = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState<string | undefined>(undefined)
  const opened = useRef(false)

  // Reconcile the roving id against the current collection every render, so a
  // removal / disable / reorder re-resolves by identity (never a stale index).
  const rovingId = resolveActiveId(resolvedActions, activeId)

  // Opening seeds the cursor to the first ENABLED row (APG: open + focus first).
  // Guarded to the open EDGE so a parent re-render (new `actions` identity) does
  // not reset the cursor mid-navigation.
  useEffect(() => {
    if (!resolvedOpen) {
      opened.current = false
      return
    }
    if (opened.current) return
    opened.current = true
    setActiveId(resolvedActions.find((a) => a.disabled !== true)?.id)
  }, [resolvedOpen, resolvedActions])

  // Move real DOM focus onto the active row (the one carrying tabIndex 0)
  // whenever the roving id changes while open.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rovingId is a trigger dependency — the effect refocuses when the active row changes, but locates the row by its live tabindex rather than reading rovingId in the body.
  useEffect(() => {
    if (!resolvedOpen) return
    actionsRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
  }, [resolvedOpen, rovingId])

  const onMenuKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (!resolvedOpen) return
    const cur = indexOf(nav, rovingId ?? "")
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveId(nav[stepIndex(nav, cur, 1)]?.value)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveId(nav[stepIndex(nav, cur, -1)]?.value)
    } else if (e.key === "Home") {
      e.preventDefault()
      const first = edgeIndex(nav, 1)
      if (first >= 0) setActiveId(nav[first]?.value)
    } else if (e.key === "End") {
      e.preventDefault()
      const last = edgeIndex(nav, -1)
      if (last >= 0) setActiveId(nav[last]?.value)
    }
  }

  const hasTitle = title !== undefined && title !== ""
  const hasMessage = message !== undefined && message !== ""
  const showHeader = titleVisibility === "visible" && (hasTitle || hasMessage)

  return (
    <Popup open={resolvedOpen} onOpenChange={setOpen} placement={placement} hasPopup="menu">
      <Popup.Trigger asChild>{trigger}</Popup.Trigger>
      <Popup.Content
        ref={ref}
        role="menu"
        closeOnFocusOut
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-action-sheet", className].filter(Boolean).join(" ")}
        aria-label={ariaLabel}
      >
        {showHeader ? (
          <div className="lq-action-sheet-header">
            {hasTitle ? (
              // Mirror Alert's header type: a title carrying a message reads as
              // the bold dialog title (title3/bold); a title-only header takes
              // the softer body/secondary role. Routed through TextLabel and
              // overridable via labelProps (spread last, ADR-0028).
              hasMessage ? (
                <TextLabel variant="title3" weight="bold" color="primary" {...labelProps}>
                  {title}
                </TextLabel>
              ) : (
                <TextLabel variant="body" color="secondary" {...labelProps}>
                  {title}
                </TextLabel>
              )
            ) : null}
            {hasMessage ? (
              <div className="lq-action-sheet-message">
                <TextLabel variant="body" color="secondary" {...messageProps}>
                  {message}
                </TextLabel>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="lq-action-sheet-actions" ref={actionsRef}>
          {resolvedActions.map((action, index) => {
            const role = action.role ?? "default"
            return (
              <button
                key={action.id}
                type="button"
                role="menuitem"
                data-action-index={index}
                tabIndex={action.id === rovingId ? 0 : -1}
                aria-disabled={action.disabled || undefined}
                data-disabled={action.disabled || undefined}
                className="lq-action-sheet-action"
                data-role={role}
                onFocus={() => {
                  if (resolvedOpen && action.disabled !== true) setActiveId(action.id)
                }}
                onClick={(event) => {
                  if (!resolvedOpen || action.disabled === true) return
                  action.onClick?.(event)
                  if (!event.defaultPrevented) setOpen(false)
                }}
                onKeyDown={onMenuKeyDown}
              >
                {/* Label routes through the shared TextLabel guard (the same
                    guard shared/menu-row uses). Every role renders regular —
                    `cancel` is NOT emphasised by weight; it is distinguished by
                    its label and its `data-role`, and `destructive` by colour +
                    label. */}
                <TextLabel variant="body" color="inherit" weight="regular">
                  {action.label}
                </TextLabel>
              </button>
            )
          })}
        </div>
      </Popup.Content>
    </Popup>
  )
}
