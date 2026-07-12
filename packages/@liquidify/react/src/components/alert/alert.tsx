"use client"

/**
 * Alert — the modal alert dialog of the `@liquidify/react` package (LQ-730).
 *
 * The web analogue of SwiftUI `.alert(_:isPresented:actions:message:)`: a
 * blocking, centered glass card that confirms an action, surfaces a short
 * message, or collects one small input. It composes the shared {@link Overlay}
 * scaffold (scrim, centering, focus trap, dismissal) with the {@link Modal}
 * dialog card (`role="dialog"`, aria auto-wiring) and fills the card slots —
 * a bold title (`Modal.Header`), an optional secondary message (`Modal.Body`),
 * an optional accessory slot (e.g. a text field), and a row of role-coded
 * action buttons (`Modal.Footer`).
 *
 * @remarks
 * Spec: LQ-730. `AlertProps extends PresentationalProps` (ADR-0023) — Alert is
 * a presentational surface, so the consumer may choose the card's glass
 * `material`. The base is tint-free (P0.B6): actions take the role palette
 * (`default · cancel · destructive`), so there is no `tint` axis to accept.
 * The inherited `ref` targets the component's semantic root — the dialog card
 * (Modal's glass element, the node carrying `role="dialog"`); it is attached
 * while the alert is open and `null` while closed.
 * The open state is a *presentation* triad
 * (`open`/`defaultOpen`/`onOpenChange`, ADR-0015), forwarded to Overlay; it is
 * NOT a value-bearing control (no `value`/`checked`). Geometry + colour resolve
 * through `var(--lq-*)` tokens via `data-*` selectors in `styles.css`; no raw
 * units live in source (ADR-0003). Glass lives on the card only — never the
 * scrim or the tonal action pills — and the card renders through Modal's
 * `GlassPrimitive` (glass is obligatory, ADR-0012/D3); Alert forwards
 * `material` / `perf` to it and never mounts the engine itself.
 *
 * @example
 * ```tsx
 * <Alert
 *   title="Delete file?"
 *   message="This can’t be undone."
 *   open={open}
 *   onOpenChange={setOpen}
 *   actions={[
 *     { label: "Cancel", role: "cancel" },
 *     { label: "Delete", role: "destructive", onPress: remove },
 *   ]}
 * />
 * ```
 */
import { type ReactElement, type ReactNode, useCallback, useState } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { Modal } from "../../shared/modal"
import { Overlay } from "../../shared/overlay"
import "../../styles.css"
import { Button } from "../button/button"
import { Text } from "../text/text"

export type { PresentationalProps } from "../../liquid-component-props"

/** The role of an alert action — drives its label colour + weight (ADR-0019). */
export type AlertActionRole = "default" | "cancel" | "destructive"

/** One button in an {@link Alert}'s action row. */
export interface AlertAction {
  /** The visible button label (also its accessible name). */
  readonly label: string
  /** Semantic role: `default` (plain), `cancel` (bold, the dismiss), `destructive` (red). */
  readonly role?: AlertActionRole
  /** Run when the action is activated; the alert then closes. */
  readonly onPress?: () => void
  /** Disable the action — dimmed, not focusable, not activatable (SwiftUI `.disabled`). */
  readonly disabled?: boolean
}

/** Props for {@link Alert}. */
export interface AlertProps extends PresentationalProps {
  /** The dialog title — required, bold; Modal wires it as the `aria-labelledby` target. */
  readonly title: string

  /** Optional secondary message; Modal wires it as the `aria-describedby` target. */
  readonly message?: string

  /** The action buttons. Exactly two short actions lay out side by side; otherwise stacked. */
  readonly actions: readonly AlertAction[]

  /** Optional accessory content (e.g. a `<TextField>`) between the message and the actions. */
  readonly children?: ReactNode

  /** Controlled open state. Passing it switches Alert to controlled mode. */
  readonly open?: boolean

  /** Uncontrolled seed for the open state (default `false`). */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every close path (action, Escape, scrim). */
  readonly onOpenChange?: (open: boolean) => void

  /** Whether Escape / a scrim tap dismiss the alert (forwarded to Overlay). Defaults to `true`. */
  readonly dismissible?: boolean
}

/**
 * The modal alert dialog. See {@link AlertProps}.
 */
export const Alert = ({
  title,
  message,
  actions,
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  dismissible,
  material,
  perf,
  className,
  ref,
}: AlertProps): ReactElement => {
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

  // Two short actions sit side by side (Cancel/Delete); one or three+ stack.
  const layout = actions.length === 2 ? "row" : "stack"

  return (
    <Overlay open={resolvedOpen} onOpenChange={setOpen} dismissible={dismissible}>
      <Modal
        ref={ref}
        size="small"
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-alert", className].filter(Boolean).join(" ")}
      >
        <Modal.Header className="lq-alert-header">
          {message !== undefined ? (
            <Text variant="title3" weight="bold" color="primary">
              {title}
            </Text>
          ) : (
            // Title-only alert: the title carries the message role, so it takes
            // the body style (body size, default weight, secondary colour).
            <Text variant="body" color="secondary">
              {title}
            </Text>
          )}
        </Modal.Header>

        {message !== undefined ? (
          <Modal.Body className="lq-alert-message">
            <Text variant="body" color="secondary">
              {message}
            </Text>
          </Modal.Body>
        ) : null}

        {children !== undefined ? <div className="lq-alert-accessory">{children}</div> : null}

        <Modal.Footer className="lq-alert-actions" data-layout={layout}>
          {actions.map((action) => {
            const role = action.role ?? "default"
            return (
              <Button
                key={`${role}:${action.label}`}
                variant="plain"
                role={role === "default" ? undefined : role}
                className="lq-alert-action"
                disabled={action.disabled}
                onClick={() => {
                  action.onPress?.()
                  setOpen(false)
                }}
              >
                {action.label}
              </Button>
            )
          })}
        </Modal.Footer>
      </Modal>
    </Overlay>
  )
}
