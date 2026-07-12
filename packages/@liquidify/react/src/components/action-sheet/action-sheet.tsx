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
 * the sheet dismisses on an outside tap, `Escape`, or any action.
 *
 * The panel reuses {@link Alert}'s / {@link Modal}'s look and feel — the same
 * frosted glass default, card padding, and tonal action pills — so an anchored
 * ActionSheet and a centered Alert read as one family; only the anchoring (no
 * scrim, no caret) differs.
 *
 * @remarks
 * Spec: LQ-729. The panel's surface is the Liquid Glass material rendered by
 * Popup's `GlassPrimitive` (glass is obligatory, ADR-0012/D3); ActionSheet
 * styles its content only — header + tonal action rows — never the glass layer.
 * `ActionSheetProps extends PresentationalProps` (ADR-0023) —
 * ActionSheet is a presentational surface, so the consumer may choose the
 * panel's glass `material`. The base is tint-free (P0.B6): ActionSheet's rows
 * take the role palette, so there is no `tint` axis to accept. The inherited
 * `ref` targets the component's semantic root — the portalled menu panel
 * (Popup.Content's glass element, the node carrying `role="menu"`); it is
 * attached while the panel is mounted and `null` while closed.
 * The open state is a *presentation* triad
 * (`open`/`defaultOpen`/`onOpenChange`, ADR-0015), forwarded to Popup as
 * controlled; it is NOT a value-bearing control. Geometry + colour resolve
 * through `var(--lq-*)` tokens via `data-*` selectors in `styles.css` (ADR-0003).
 *
 * @example
 * ```tsx
 * <ActionSheet
 *   trigger={<Button>Show actions</Button>}
 *   actions={[
 *     { label: "Take Photo" },
 *     { label: "Choose from Library" },
 *     { label: "Delete", role: "destructive", onPress: remove },
 *   ]}
 * />
 * ```
 */
import {
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { Popup, type PopupPlacement } from "../../shared/popup"
import "../../styles.css"
import { Text } from "../text/text"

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
  /** The visible row label (also its accessible name). */
  readonly label: string
  /** Semantic role: `default` (plain), `cancel` (bold), `destructive` (red). */
  readonly role?: ActionSheetActionRole
  /** Run when the row is activated; the sheet then closes. */
  readonly onPress?: () => void
  /** Disable the row — dimmed, `aria-disabled`, skipped by roving focus, not activatable. */
  readonly disabled?: boolean
}

/** Props for {@link ActionSheet}. */
export interface ActionSheetProps extends PresentationalProps {
  /** The element that opens the sheet — merged onto `Popup.Trigger` via `asChild`. */
  readonly trigger: ReactNode

  /** The action rows. */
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

  /** Fires with the next open state on every close path (action, Escape, outside tap). */
  readonly onOpenChange?: (open: boolean) => void
}

/**
 * The anchored action menu. See {@link ActionSheetProps}.
 */
export const ActionSheet = ({
  trigger,
  actions,
  title,
  message,
  titleVisibility = "automatic",
  placement = "bottom",
  open,
  defaultOpen = false,
  onOpenChange,
  material,
  perf,
  className,
  ref,
}: ActionSheetProps): ReactElement => {
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const resolvedOpen = isControlled ? open : internalOpen

  const setOpen = useCallback(
    (next: boolean): void => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  // APG menu keyboard model: roving DOM focus across the ENABLED menuitems
  // (disabled rows are skipped, mirroring Picker). `activeIndex` is the roving
  // cursor; the panel is portalled, so we query it through the actions container
  // ref rather than threading a panel ref out of Popup.
  const actionsRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const opened = useRef(false)

  // The enabled action indices, in order — the roving ring.
  const enabled = actions.flatMap((a, i) => (a.disabled === true ? [] : [i]))
  // Step the cursor by `dir` within the enabled ring, clamped at the ends.
  const moveActive = (cur: number, dir: 1 | -1): number => {
    const next = enabled.indexOf(cur) + dir
    return next < 0 || next >= enabled.length ? cur : (enabled[next] as number)
  }

  // Opening seeds the cursor to the first ENABLED item (APG: open + focus first).
  // Guarded to the open EDGE so a parent re-render (new `actions` identity) does
  // not reset the cursor mid-navigation.
  useEffect(() => {
    if (!resolvedOpen) {
      opened.current = false
      return
    }
    if (opened.current) return
    opened.current = true
    setActiveIndex(actions.findIndex((a) => a.disabled !== true))
  }, [resolvedOpen, actions])

  // Move real DOM focus onto the active menuitem whenever it changes while open.
  useEffect(() => {
    if (!resolvedOpen) return
    actionsRef.current?.querySelector<HTMLElement>(`[data-action-index="${activeIndex}"]`)?.focus()
  }, [resolvedOpen, activeIndex])

  const onMenuKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((i) => moveActive(i, 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((i) => moveActive(i, -1))
    } else if (e.key === "Home") {
      e.preventDefault()
      setActiveIndex(enabled[0] ?? -1)
    } else if (e.key === "End") {
      e.preventDefault()
      setActiveIndex(enabled.at(-1) ?? -1)
    }
  }

  const showHeader = titleVisibility === "visible" && (title !== undefined || message !== undefined)

  return (
    <Popup open={resolvedOpen} onOpenChange={setOpen} placement={placement} hasPopup="menu">
      <Popup.Trigger asChild>{trigger}</Popup.Trigger>
      <Popup.Content
        ref={ref as Ref<HTMLDivElement> | undefined}
        role="menu"
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-action-sheet", className].filter(Boolean).join(" ")}
        aria-label={title ?? "Actions"}
      >
        {showHeader ? (
          <div className="lq-action-sheet-header">
            {title !== undefined ? (
              // Mirror Alert's header type: a title carrying a message reads as
              // the bold dialog title (title3/bold); a title-only header takes
              // the softer body/secondary role.
              message !== undefined ? (
                <Text variant="title3" weight="bold" color="primary">
                  {title}
                </Text>
              ) : (
                <Text variant="body" color="secondary">
                  {title}
                </Text>
              )
            ) : null}
            {message !== undefined ? (
              <div className="lq-action-sheet-message">
                <Text variant="body" color="secondary">
                  {message}
                </Text>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="lq-action-sheet-actions" ref={actionsRef}>
          {actions.map((action, index) => {
            const role = action.role ?? "default"
            return (
              <button
                key={`${role}:${action.label}`}
                type="button"
                role="menuitem"
                data-action-index={index}
                tabIndex={index === activeIndex ? 0 : -1}
                aria-disabled={action.disabled || undefined}
                data-disabled={action.disabled || undefined}
                className="lq-action-sheet-action"
                data-role={role}
                onClick={() => {
                  if (action.disabled === true) return
                  action.onPress?.()
                  setOpen(false)
                }}
                onKeyDown={onMenuKeyDown}
              >
                <Text variant="body" color="inherit" weight="regular">
                  {action.label}
                </Text>
              </button>
            )
          })}
        </div>
      </Popup.Content>
    </Popup>
  )
}
