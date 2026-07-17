"use client"

/**
 * Dialog — the generic modal-dialog container of the `@liquidify/react`
 * package (LQ-748).
 *
 * SKELETON — Phase 5 test-first scaffold. This file intentionally renders
 * nothing meaningful yet: it exists only so `dialog.test.tsx` /
 * `dialog.e2e.spec.ts` compile against a real module and fail red against a
 * stub, per the TDD ordering gate (`tdd_ordering`). The real implementation —
 * composing the shared `Overlay` + `Modal` primitives, the action collection,
 * the content-driven layout, and the typography defaults — lands in the
 * `/implement` phase per `spec.md`.
 *
 * @remarks
 * Spec: LQ-748 (`spec.md`). Dialog is the public promotion of the internal
 * shared `<Modal>` primitive (`src/shared/modal.tsx`) — the generic titled
 * modal container of which `Alert` (`components/alert/`) is the rigid preset.
 * `DialogProps extends SizedPresentationalProps<HTMLDivElement>` (ADR-0023,
 * amended for LQ-748 to add the sized-presentational base): a presentational
 * surface, not value-bearing.
 */
import { GlassPrimitive } from "@liquidify/glass"
import type { ReactElement, ReactNode } from "react"
import type { SizedPresentationalProps } from "../../liquid-component-props"
import type { LabelProps } from "../../shared/text-label"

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
  /** Run when the action is activated; the dialog then closes. */
  readonly onPress?: () => void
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

  /** The action buttons. Exactly two lay out side by side; otherwise stacked. */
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

  /** Controlled open state. Passing it switches Dialog to controlled mode. */
  readonly open?: boolean

  /** Uncontrolled seed for the open state (default `false`). */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every close path (action, Escape, scrim). */
  readonly onOpenChange?: (open: boolean) => void

  /** Whether Escape / a scrim tap dismiss the dialog (forwarded to Overlay). Defaults to `true`. */
  readonly dismissible?: boolean
}

/**
 * Dialog — SKELETON (Phase 5 scaffold). See the file header: this render is
 * deliberately NOT the spec'd behaviour. It renders a single glass surface
 * unconditionally — ignoring `open`/`defaultOpen`, the action collection, the
 * description/children body, and the Overlay/Modal composition entirely — so
 * every behavioural assertion in `dialog.test.tsx` / `dialog.e2e.spec.ts`
 * fails red against it, while still consuming every inherited base axis
 * (`className`, `material`, `perf`, `ref`, `size`) so the shared-props-base
 * checkers pass on the stub. The real render lands in `/implement`.
 */
export const Dialog = ({ title, material, perf, className, ref, size = "regular" }: DialogProps): ReactElement => (
  <GlassPrimitive
    ref={ref}
    material={material}
    perf={perf}
    className={["lq-dialog", className].filter(Boolean).join(" ")}
    data-size={size}
  >
    {title}
  </GlassPrimitive>
)
