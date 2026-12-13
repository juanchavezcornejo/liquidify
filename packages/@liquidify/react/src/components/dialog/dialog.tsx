"use client"

/**
 * Dialog — the generic modal-dialog container of the `@liquidify/react`
 * package (LQ-748).
 *
 * The web analogue of the SwiftUI `.alert(_:isPresented:actions:message:)`
 * presentation family, generalised to the WAI-ARIA **dialog (modal)** pattern:
 * a blocking, centered glass card that interrupts the flow to present a
 * **title**, an optional **description** or arbitrary body `children`, an
 * optional accessory well (one small nested control), and a row of role-coded
 * **action** buttons. It composes the shared {@link Overlay} scaffold (scrim,
 * centering, focus trap, `inert` background, dismissal) with the {@link Modal}
 * dialog card (`role="dialog"`, `aria-modal`, aria auto-wiring) and fills the
 * card slots.
 *
 * @remarks
 * Spec: LQ-748 (`spec.md`). Dialog is the **public promotion of the internal
 * shared `<Modal>` primitive** (`src/shared/modal.tsx`) — the generic titled
 * modal container of which `Alert` (`components/alert/`) is the rigid preset.
 * Where `Alert` maps SwiftUI `.alert` 1:1 (single-string `message`, pinned card
 * width, no size axis), Dialog opens the same scaffold up: an arbitrary
 * `children` body, an optional accessory slot, and a public **size** axis.
 *
 * `DialogProps extends SizedPresentationalProps<HTMLDivElement>` (ADR-0023,
 * amended for LQ-748): a presentational surface, so the consumer may choose the
 * card's size and override its inherited glass material and perf. It is **not value-bearing**: Dialog threads no
 * `value`/`checked`; any nested accessory owns its own value. The open state is
 * a *presentation* triad (`open`/`defaultOpen`/`onOpenChange`, ADR-0015), run
 * through the shared {@link useControllableState} machine and forwarded to
 * Overlay.
 *
 * Actions are a **collection**: every {@link DialogAction} carries a stable,
 * consumer-supplied `id` (charter §8, §16.6). Rows key by `id` — never
 * `role+label` — so two actions may share a visible label without colliding; a
 * duplicate `id`, or an empty `actions` collection, is a dev-time error via the
 * shared {@link resolveCollection} contract. Because every enabled action press
 * closes the dialog, an enabled action is always a dismiss path; `dismissible`
 * gates only Escape/scrim on top of that. The degenerate configs that would
 * leave no escape (empty `actions`, or `dismissible={false}` with no enabled
 * action) dev-warn — production render is unchanged.
 *
 * The title and description route through the shared {@link TextLabel} guard
 * (ADR-0028): the component supplies the HIG default first and spreads a
 * consumer `labelProps` / `descriptionProps` **last**, so an explicit override
 * wins. The public `size` vocabulary (`small · regular · large`, the sanctioned
 * `SIZE_SCALE` subset — ADR-0018) is preserved verbatim on the card's
 * `data-size` attribute, which Dialog's CSS keys the card width off; Modal
 * stamps `data-size` unchanged, so the DOM reflects the public prop rather than
 * Modal's internal width vocabulary.
 *
 * Geometry + colour resolve through `var(--lq-*)` tokens via `data-*` selectors
 * in `styles.css`; no raw units live in source (ADR-0003). Glass lives on the
 * card only — never the scrim, the tonal action pills, or the accessory well —
 * and the card renders through Modal's `GlassPrimitive`; Dialog forwards
 * `material` / `perf` to it and never mounts the engine itself.
 *
 * @example
 * ```tsx
 * <Dialog
 *   title="Delete file?"
 *   description="This can’t be undone."
 *   open={open}
 *   onOpenChange={setOpen}
 *   actions={[
 *     { id: "cancel", label: "Cancel", role: "cancel" },
 *     { id: "delete", label: "Delete", role: "destructive", onClick: remove },
 *   ]}
 * />
 * ```
 */
import { type MouseEvent, type ReactElement, type ReactNode, useCallback, useLayoutEffect, useRef } from "react"
import type { SizedPresentationalProps } from "../../liquid-component-props"
import { resolveCollection } from "../../shared/collection/collection"
import { useForwardedRef, useMergedRefs } from "../../shared/merge-refs"
import { Modal, type ModalSize } from "../../shared/modal"
import { Overlay } from "../../shared/overlay"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export type { SizedPresentationalProps } from "../../liquid-component-props"

/** The role of a {@link DialogAction} — drives its label colour (ADR-0019). */
export type DialogActionRole = "default" | "cancel" | "destructive"

/** One button in a {@link Dialog}'s action row (the SwiftUI `.alert` `actions` analogue). */
export interface DialogAction {
  /**
   * Stable, consumer-supplied identity (charter §8, §16.6). The React key and
   * collection identity — never derived from `role`/`label`, so two actions
   * may share a visible `label` without colliding. A duplicate `id` is a dev
   * error.
   */
  readonly id: string
  /** The visible button label (also its accessible name). */
  readonly label: string
  /** Semantic role: `default` (plain), `cancel` (the Escape/scrim dismiss default), `destructive` (red). */
  readonly role?: DialogActionRole
  /** Emphasize the primary action with a filled button. Defaults to false. */
  readonly prominent?: boolean
  /** Runs once with the native click event. preventDefault() cancels automatic dismissal. */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  /** Disable the action — dimmed, not focusable, not activatable (SwiftUI `.disabled`). */
  readonly disabled?: boolean
}

/** The `size` axis Dialog implements — its public differentiator from `Alert` (spec ## Sizes). */
export type DialogSize = "small" | "regular" | "large"

/** Props for {@link Dialog}. See `spec.md` for the full contract. */
export interface DialogProps extends SizedPresentationalProps<HTMLDivElement> {
  /** The dialog title — required; the `aria-labelledby` target. */
  readonly title: string

  /** Optional secondary description; the `aria-describedby` target. */
  readonly description?: string

  /** Arbitrary body content — the generic-Dialog superset over Alert's single-string `message`. */
  readonly children?: ReactNode

  /** Actions in declaration order. Two share a row when their intrinsic widths fit, wrapping when needed; otherwise stacked. */
  readonly actions: readonly DialogAction[]

  /** Per-instance typography override for the title (ADR-0028). Spread last. */
  readonly labelProps?: LabelProps

  /** Per-instance typography override for the description (ADR-0028). Spread last. */
  readonly descriptionProps?: LabelProps

  /**
   * Card size — the `small · regular · large` subset of the canonical size
   * scale (Dialog-only; Alert pins `small`).
   *
   * @defaultValue `"regular"`
   */
  readonly size?: DialogSize

  /**
   * Sets visibility in controlled mode. Omit it to let the component manage visibility from defaultOpen.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state (default `false`).
   * @defaultValue false
   */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every close path (action, Escape, scrim). */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * Whether Escape / a scrim tap dismiss the dialog (forwarded to Overlay). Defaults to `true`.
   * @defaultValue true
   */
  readonly dismissible?: boolean
}

/**
 * The generic modal dialog. See {@link DialogProps}.
 */
export const Dialog = ({
  title,
  description,
  children,
  actions,
  labelProps,
  descriptionProps,
  size = "regular",
  open,
  defaultOpen = false,
  onOpenChange,
  dismissible,
  material,
  perf,
  className,
  ref,
}: DialogProps): ReactElement => {
  const [cardRef, setCardRef] = useForwardedRef<HTMLDivElement>(ref)
  const resizeObserverRef = useRef<ResizeObserver | null>(null)
  const ownCardObservation = useCallback(
    (_node: HTMLDivElement | null) => () => {
      resizeObserverRef.current?.disconnect()
      resizeObserverRef.current = null
    },
    [],
  )
  const mergedCardRef = useMergedRefs(setCardRef, ownCardObservation)
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Dialog",
    propName: "open",
  })

  // Collection identity (§16.6): key rows by the consumer-supplied `id`, and
  // dev-validate id uniqueness (first occurrence wins in every environment).
  const resolvedActions = resolveCollection(actions, "Dialog")

  // Overflow clipping changes the glass edge coat even on a fitting card.
  // Enable scrolling only when content actually exceeds the bounded height.
  // Measure every commit and observe direct slots so nested content, fonts,
  // viewport changes, and text enlargement can update a capped card as well.
  useLayoutEffect(() => {
    if (!resolvedOpen) return
    const card = cardRef.current
    if (card === null) return
    const update = (): void => {
      card.toggleAttribute("data-scrollable", card.scrollHeight > card.clientHeight + 1)
    }
    update()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(update)
    resizeObserverRef.current = observer
    observer.observe(card)
    for (const slot of card.children) observer.observe(slot)
    return () => {
      if (resizeObserverRef.current !== observer) return
      observer.disconnect()
      resizeObserverRef.current = null
    }
  })

  // Dev-only invariants: a dialog must retain a dismiss path. Every enabled
  // action press closes, so an enabled action IS a dismiss path; empty actions,
  // or `dismissible={false}` with no enabled action, would trap focus with no
  // escape. Read `console.error` at call time (call-time lookup keeps test
  // spies observable; `no_debug_statements` guards direct `console.*` call
  // sites, which these intentional warnings are not).
  if (process.env.NODE_ENV !== "production") {
    if (resolvedActions.length === 0) {
      const { error: reportEmptyActions } = console
      reportEmptyActions(
        "[Dialog] `actions` is empty — a dialog needs at least one action so it always has a dismiss path.",
      )
    } else if (dismissible === false && !resolvedActions.some((action) => !action.disabled)) {
      const { error: reportNoDismissPath } = console
      reportNoDismissPath(
        "[Dialog] `dismissible={false}` with no enabled action leaves no dismiss path — " +
          "the modal would trap focus with no escape. Provide at least one enabled action.",
      )
    }
  }

  // Body vs accessory routing (spec ## Anatomy): a `description` is the body
  // text and pushes any `children` into the accessory well; with no
  // `description`, `children` ARE the body (the generic superset over Alert's
  // single-string message). A title-only dialog carries neither.
  const hasDescription = description !== undefined
  const bodyIsChildren = !hasDescription && children !== undefined
  const showBody = hasDescription || bodyIsChildren
  const showAccessory = hasDescription && children !== undefined

  // Two actions use a wrapping row; one or three+ stack in declaration order.
  const layout = resolvedActions.length === 2 ? "row" : "stack"

  return (
    <Overlay open={resolvedOpen} onOpenChange={setOpen} dismissible={dismissible}>
      <Modal
        ref={mergedCardRef}
        // Dialog preserves its PUBLIC size vocab (`small · regular · large`) on
        // the DOM: Modal stamps `data-size` verbatim and Dialog's CSS keys the
        // card width off `.lq-dialog[data-size]`. The Modal size *type* lists
        // `medium` (not `regular`), so the value is bridged across the vocab —
        // the cast changes the type only, never the runtime value.
        size={size as ModalSize}
        material={material}
        perf={perf}
        className={["lq-dialog", className].filter(Boolean).join(" ")}
      >
        <Modal.Header className="lq-dialog-header">
          {showBody ? (
            <TextLabel variant="title3" weight="bold" color="primary" {...labelProps}>
              {title}
            </TextLabel>
          ) : (
            // Title-only dialog: the title carries the body role — body size,
            // default weight, secondary colour.
            <TextLabel variant="body" color="secondary" {...labelProps}>
              {title}
            </TextLabel>
          )}
        </Modal.Header>

        {showBody ? (
          <Modal.Body className="lq-dialog-body">
            {hasDescription ? (
              <TextLabel variant="body" color="secondary" {...descriptionProps}>
                {description}
              </TextLabel>
            ) : (
              children
            )}
          </Modal.Body>
        ) : null}

        {showAccessory ? <div className="lq-dialog-accessory">{children}</div> : null}

        <Modal.Footer className="lq-dialog-actions" data-layout={layout}>
          {resolvedActions.map((action) => {
            const role = action.role ?? "default"
            return (
              <Button
                aria-label={action.label}
                key={action.id}
                variant={action.prominent ? "borderedProminent" : "plain"}
                role={role === "default" ? undefined : role}
                className="lq-dialog-action"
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
