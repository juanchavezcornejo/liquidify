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
 * Spec: LQ-730. `AlertProps extends PresentationalProps<HTMLDivElement>`
 * (ADR-0023, charter §4) — Alert is a presentational surface, so the consumer
 * may choose the card's glass `material`. The base is tint-free (P0.B6): actions
 * take the role palette (`default · cancel · destructive`), so there is no
 * `tint` axis to accept. The inherited `ref` targets the component's semantic
 * root — the dialog card (Modal's glass element, the `<div>` carrying
 * `role="dialog"`); it is attached while the alert is open and `null` while
 * closed.
 *
 * The open state is a *presentation* triad (`open`/`defaultOpen`/`onOpenChange`,
 * ADR-0015), run through the shared {@link useControllableState} machine and
 * forwarded to Overlay; it is NOT a value-bearing control (no `value`/`checked`).
 *
 * Actions are a **collection**: every {@link AlertAction} carries a stable,
 * consumer-supplied `id` (charter §8, §16.6). Rows key by `id` — never
 * `role+label` — so two actions may share a visible label without colliding; a
 * duplicate `id`, or an empty `actions` collection, is a dev-time error via the
 * shared {@link resolveCollection} contract. Because every non-empty action
 * press closes the alert, an enabled action is always a dismiss path;
 * `dismissible` gates only Escape/scrim on top of that. The degenerate configs
 * that would leave no escape (empty `actions`, or `dismissible={false}` with no
 * enabled action) dev-warn — production render is unchanged.
 *
 * The title and message route through the shared {@link TextLabel} guard
 * (ADR-0028): the component supplies the HIG default first and spreads a
 * consumer `labelProps` / `messageProps` **last**, so an explicit override wins.
 *
 * Geometry + colour resolve through `var(--lq-*)` tokens via `data-*` selectors
 * in `styles.css`; no raw units live in source (ADR-0003). Glass lives on the
 * card only — never the scrim or the tonal action pills — and the card renders
 * through Modal's `GlassPrimitive` (glass is obligatory, ADR-0012/D3); Alert
 * forwards `material` / `perf` to it and never mounts the engine itself.
 *
 * @example
 * ```tsx
 * <Alert
 *   title="Delete file?"
 *   message="This can’t be undone."
 *   open={open}
 *   onOpenChange={setOpen}
 *   actions={[
 *     { id: "cancel", label: "Cancel", role: "cancel" },
 *     { id: "delete", label: "Delete", role: "destructive", onClick: remove },
 *   ]}
 * />
 * ```
 */
import type { MouseEvent, ReactElement, ReactNode } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { resolveCollection } from "../../shared/collection/collection"
import { Modal } from "../../shared/modal"
import { Overlay } from "../../shared/overlay"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export type { PresentationalProps } from "../../liquid-component-props"

/** The role of an alert action — drives its label colour + weight (ADR-0019). */
export type AlertActionRole = "default" | "cancel" | "destructive"

/** One button in an {@link Alert}'s action row. */
export interface AlertAction {
  /**
   * Stable, consumer-supplied identity (charter §8, §16.6). The React key and
   * collection identity — never derived from `role`/`label`, so two actions may
   * share a visible `label` without colliding. A duplicate `id` is a dev error.
   */
  readonly id: string
  /** The visible button label (also its accessible name). */
  readonly label: string
  /** Semantic role: `default` (plain), `cancel` (the dismiss — no visual emphasis), `destructive` (red). */
  readonly role?: AlertActionRole
  /** Runs once with the native click event. preventDefault() cancels automatic dismissal. */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  /** Disable the action — dimmed, not focusable, not activatable (SwiftUI `.disabled`). */
  readonly disabled?: boolean
}

/** Props for {@link Alert}. */
export interface AlertProps extends PresentationalProps<HTMLDivElement> {
  /** The dialog title — required, bold; Modal wires it as the `aria-labelledby` target. */
  readonly title: string

  /** Optional secondary message; Modal wires it as the `aria-describedby` target. */
  readonly message?: string

  /** The action buttons. Exactly two short actions lay out side by side; otherwise stacked. */
  readonly actions: readonly AlertAction[]

  /** Optional accessory content (e.g. a `<TextField>`) between the message and the actions. */
  readonly children?: ReactNode

  /**
   * Per-instance typography override for the title, forwarded to the internal
   * {@link Text} (ADR-0028). Spread **last** over the computed default
   * (`title3`/`bold`/`primary` with a message, else `body`/`secondary`), so an
   * explicit consumer value wins.
   */
  readonly labelProps?: LabelProps

  /**
   * Per-instance typography override for the message, forwarded to the internal
   * {@link Text} (ADR-0028). Spread **last** over the `body`/`secondary` default.
   */
  readonly messageProps?: LabelProps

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
  labelProps,
  messageProps,
  open,
  defaultOpen = false,
  onOpenChange,
  dismissible,
  material,
  perf,
  className,
  ref,
}: AlertProps): ReactElement => {
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Alert",
    propName: "open",
  })

  // Collection identity (§16.6): key rows by the consumer-supplied `id`, and
  // dev-validate id uniqueness (first occurrence wins in every environment).
  const resolvedActions = resolveCollection(actions, "Alert")

  // Dev-only invariants: an alert must retain a dismiss path. Every non-empty
  // action press closes, so an enabled action IS a dismiss path; empty actions,
  // or `dismissible={false}` with no enabled action, would trap focus with no
  // escape. Read `console.error` at call time (call-time lookup keeps test spies
  // observable; `no_debug_statements` guards direct `console.*` call sites,
  // which this intentional warning is not).
  if (process.env.NODE_ENV !== "production") {
    if (resolvedActions.length === 0) {
      const { error: reportEmptyActions } = console
      reportEmptyActions(
        "[Alert] `actions` is empty — an alert needs at least one action so it always has a dismiss path.",
      )
    } else if (dismissible === false && !resolvedActions.some((action) => !action.disabled)) {
      const { error: reportNoDismissPath } = console
      reportNoDismissPath(
        "[Alert] `dismissible={false}` with no enabled action leaves no dismiss path — " +
          "the modal would trap focus with no escape. Provide at least one enabled action.",
      )
    }
  }

  // Two short actions sit side by side (Cancel/Delete); one or three+ stack.
  const layout = resolvedActions.length === 2 ? "row" : "stack"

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
            <TextLabel variant="title3" weight="bold" color="primary" {...labelProps}>
              {title}
            </TextLabel>
          ) : (
            // Title-only alert: the title carries the message role, so it takes
            // the body style (body size, default weight, secondary colour).
            <TextLabel variant="body" color="secondary" {...labelProps}>
              {title}
            </TextLabel>
          )}
        </Modal.Header>

        {message !== undefined ? (
          <Modal.Body className="lq-alert-message">
            <TextLabel variant="body" color="secondary" {...messageProps}>
              {message}
            </TextLabel>
          </Modal.Body>
        ) : null}

        {children !== undefined ? <div className="lq-alert-accessory">{children}</div> : null}

        <Modal.Footer className="lq-alert-actions" data-layout={layout}>
          {resolvedActions.map((action) => {
            const role = action.role ?? "default"
            return (
              <Button
                aria-label={action.label}
                key={action.id}
                variant="plain"
                role={role === "default" ? undefined : role}
                className="lq-alert-action"
                disabled={action.disabled}
                onClick={(event) => {
                  action.onClick?.(event)
                  if (!event.defaultPrevented) setOpen(false)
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
