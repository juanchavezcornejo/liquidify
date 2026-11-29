"use client"

/**
 * Modal — the shared dialog card of the `@liquidify/react` package (LQ-721).
 *
 * The glass surface centered inside {@link Overlay}. Overlay owns the
 * *presentation + behaviour* scaffold (portal, scrim, centering, focus trap,
 * inert background, dismissal); Modal owns the *dialog contract*: a glass card
 * with `role="dialog"` + `aria-modal`, and the `Modal.Header` / `Modal.Body` /
 * `Modal.Footer` layout slots.
 *
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — a shared internal primitive,
 * like Overlay / Thumb / Track. Composed by public components (Alert), never
 * exported from the package barrel.
 *
 * @remarks
 * - **aria auto-wiring.** Modal scans its direct children for `Modal.Header`
 *   and `Modal.Body`; when present it mints an id (`useId`) for each and wires
 *   `aria-labelledby` → Header, `aria-describedby` → Body. Consumers stop
 *   threading ids by hand. A title-only dialog (no Body) gets no stale
 *   `aria-describedby`; a Body-only dialog falls back to `aria-label`.
 * - **Glass on the card.** The dialog surface is the glass element — mirrors
 *   Toggle's "glass on the moving element only" rule; the scrim (Overlay) is
 *   never glass.
 *
 * @example
 * ```tsx
 * <Overlay open={open} onOpenChange={setOpen}>
 *   <Modal>
 *     <Modal.Header>Delete file?</Modal.Header>
 *     <Modal.Body>This can’t be undone.</Modal.Body>
 *     <Modal.Footer>{actions}</Modal.Footer>
 *   </Modal>
 * </Overlay>
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useId,
} from "react"
import type { PresentationalProps } from "../liquid-component-props"

/** Ids the Header / Body slots stamp so Modal can point aria-* at them. */
interface ModalSlotIds {
  readonly headerId: string
  readonly bodyId: string
}

const ModalSlotContext = /* @__PURE__ */ createContext<ModalSlotIds | null>(null)

/**
 * Card sizing axis. Fixed widths (`small · medium · large`) clamp to the
 * viewport; `fullscreen` fills the padded Overlay area (its space-20 inset is
 * the margin); `dynamic` sizes to content. Resolved via `data-size` selectors
 * in `styles.css`.
 */
export type ModalSize = "small" | "medium" | "large" | "fullscreen" | "dynamic"

/** Props for {@link Modal}. */
export interface ModalProps extends PresentationalProps {
  /** The dialog content — typically `Modal.Header` / `Modal.Body` / `Modal.Footer`. */
  readonly children: ReactNode

  /**
   * Card size — `small · medium · large · fullscreen · dynamic`.
   * @defaultValue `"dynamic"`
   */
  readonly size?: ModalSize

  /** Accessible name when there is no `Modal.Header` to label the dialog. */
  readonly "aria-label"?: string
}

/**
 * The dialog card. See {@link ModalProps}. Auto-labels from `Modal.Header` and
 * describes from `Modal.Body` when those slots are present.
 */

/** Props shared by the layout slots — a `<div>` with merged class + rest. */
type ModalSlotProps = ComponentPropsWithoutRef<"div">

/** Title region; labels the dialog (`aria-labelledby` target). */
const ModalHeader = ({ className, children, ...rest }: ModalSlotProps): ReactElement => {
  const ids = useContext(ModalSlotContext)
  return (
    <div id={ids?.headerId} className={["lq-modal-header", className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </div>
  )
}

/** Body region; describes the dialog (`aria-describedby` target). */
const ModalBody = ({ className, children, ...rest }: ModalSlotProps): ReactElement => {
  const ids = useContext(ModalSlotContext)
  return (
    <div id={ids?.bodyId} className={["lq-modal-body", className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </div>
  )
}

/** Actions region; layout only, no aria wiring. */
const ModalFooter = ({ className, children, ...rest }: ModalSlotProps): ReactElement => (
  <div className={["lq-modal-footer", className].filter(Boolean).join(" ")} {...rest}>
    {children}
  </div>
)

export const Modal = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Modal = ({
    children,
    material,
    perf,
    className,
    ref,
    size = "dynamic",
    "aria-label": ariaLabel,
  }: ModalProps): ReactElement => {
    const headerId = useId()
    const bodyId = useId()

    // Detect which slots the consumer actually rendered, so aria-* points only at
    // present targets (no stale describedby on a title-only dialog). Scan direct
    // children by element type — synchronous, no mount-time registration.
    let hasHeader = false
    let hasBody = false
    for (const child of Children.toArray(children)) {
      if (!isValidElement(child)) continue
      if (child.type === ModalHeader) hasHeader = true
      else if (child.type === ModalBody) hasBody = true
    }

    return (
      <GlassPrimitive
        ref={ref as Ref<HTMLDivElement> | undefined}
        material={material}
        perf={perf}
        className={["lq-modal", className].filter(Boolean).join(" ")}
        data-size={size}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={hasHeader ? headerId : undefined}
        aria-describedby={hasBody ? bodyId : undefined}
        tabIndex={-1}
      >
        <ModalSlotContext.Provider value={{ headerId, bodyId }}>{children}</ModalSlotContext.Provider>
      </GlassPrimitive>
    )
  }
  Modal.Header = ModalHeader
  Modal.Body = ModalBody
  Modal.Footer = ModalFooter
  return Modal
})()
