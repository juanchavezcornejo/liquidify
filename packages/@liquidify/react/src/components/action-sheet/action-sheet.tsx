"use client"

/**
 * ActionSheet — the anchored action menu of the `@liquidify/react` package
 * (LQ-729).
 *
 * The web analogue of SwiftUI
 * `.confirmationDialog(_:isPresented:titleVisibility:)`: a short list of actions
 * in a floating glass panel anchored to its trigger with a caret, the iPad
 * `.confirmationDialog` form. It composes the shared {@link Popup} primitive
 * (portal, anchoring, caret, dismissal, ARIA) and owns an optional header (shown
 * only when `titleVisibility="visible"`) and the role-coded action rows. Unlike
 * {@link Alert} there is **no full-screen overlay** — the page stays visible and
 * the sheet dismisses on an outside tap, `Escape`, or any action.
 *
 * @remarks
 * Spec: LQ-729. The panel's surface is the Liquid Glass material rendered by
 * Popup's `GlassPrimitive` (glass is obligatory, ADR-0012/D3); ActionSheet
 * styles its content only — header + tonal action rows — never the glass layer.
 * `ActionSheetProps extends PresentationalProps` (ADR-0023) —
 * ActionSheet is a presentational surface, so the consumer may choose the
 * panel's glass `material`. The open state is a *presentation* triad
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
import { type ReactElement, type ReactNode, useCallback, useState } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { Popup, type PopupPlacement } from "../../shared/popup"
import "../../styles.css"
import { Text } from "../text/text"

export type { PresentationalProps } from "../../liquid-component-props"

/** The role of an action — drives its label colour + weight (ADR-0019). */
export type ActionSheetActionRole = "default" | "cancel" | "destructive"

/** When the header (title + message) is shown — the SwiftUI `titleVisibility`. */
export type ActionSheetTitleVisibility = "automatic" | "visible" | "hidden"

/** One row in an {@link ActionSheet}. */
export interface ActionSheetAction {
  /** The visible row label (also its accessible name). */
  readonly label: string
  /** Semantic role: `default` (plain), `cancel` (bold), `destructive` (red). */
  readonly role?: ActionSheetActionRole
  /** Run when the row is activated; the sheet then closes. */
  readonly onPress?: () => void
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
  readonly placement?: PopupPlacement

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

  const showHeader = titleVisibility === "visible" && (title !== undefined || message !== undefined)

  return (
    <Popup open={resolvedOpen} onOpenChange={setOpen} placement={placement} hasPopup="menu">
      <Popup.Trigger asChild>{trigger}</Popup.Trigger>
      <Popup.Content
        role="menu"
        caret
        material={material}
        perf={perf}
        className={["lq-action-sheet", className].filter(Boolean).join(" ")}
        aria-label={title ?? "Actions"}
      >
        {showHeader ? (
          <div className="lq-action-sheet-header">
            {title !== undefined ? (
              <Text variant="footnote" weight="semibold" color="secondary">
                {title}
              </Text>
            ) : null}
            {message !== undefined ? (
              <div className="lq-action-sheet-message">
                <Text variant="caption" color="tertiary">
                  {message}
                </Text>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="lq-action-sheet-actions">
          {actions.map((action) => {
            const role = action.role ?? "default"
            return (
              <button
                key={`${role}:${action.label}`}
                type="button"
                role="menuitem"
                className="lq-action-sheet-action"
                data-role={role}
                onClick={() => {
                  action.onPress?.()
                  setOpen(false)
                }}
              >
                <Text variant="body" color="inherit" weight={role === "cancel" ? "semibold" : "regular"}>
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
