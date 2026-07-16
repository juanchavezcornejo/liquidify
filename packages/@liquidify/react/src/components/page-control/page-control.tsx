"use client"

/**
 * PageControl — scaffold stub (LQ-715).
 *
 * This is the pre-implementation skeleton: it typechecks against the full
 * public surface described in `spec.md`, consumes the glass engine and every
 * inherited prop (so `glass_required` / `public_prop_consumption` are green),
 * but renders no dots, no backing plate, and none of the documented
 * `role="tablist"` / `role="tab"` semantics yet — so every behavioural test
 * in `page-control.test.tsx` / `page-control.e2e.spec.ts` fails against it
 * (TDD red). `/implement` fills this in to green.
 *
 * @remarks
 * Spec: LQ-715. See `spec.md` for the full behavioural contract.
 *
 * Naming note: the spec's controlled triad is `value` / `defaultValue` /
 * `onChange` (ADR-0015's library-wide value-bearing convention), not a
 * domain-specific `page` / `onPageChange` pair — `controlled_props` only
 * recognises the former.
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, Ref } from "react"
import type { ControlProps } from "../../liquid-component-props"

export type { ControlProps } from "../../liquid-component-props"

/**
 * Props for the {@link PageControl} component.
 *
 * Extends {@link ControlProps}`<HTMLDivElement>` — PageControl is not sizable
 * and carries no `tint` (ADR-0019, ADR-0023): the dots stay system-neutral,
 * and there is one fixed dot/plate geometry.
 */
export interface PageControlProps extends ControlProps<HTMLDivElement> {
  /** Total number of pages (`UIPageControl.numberOfPages`). Required. */
  readonly count: number

  /** Controlled current page index (0-based). */
  readonly value?: number

  /** Uncontrolled seed for the current page index. @defaultValue `0` */
  readonly defaultValue?: number

  /** Fires with the next 0-based index whenever the page changes. */
  readonly onChange?: (index: number) => void

  /** Whether the dot row renders. @defaultValue `"automatic"` */
  readonly indexDisplay?: "always" | "automatic" | "never"

  /**
   * Whether/when the frosted backing plate renders. Maps SwiftUI
   * `PageIndexViewStyle.BackgroundDisplayMode.interactive` (the plate reveals
   * only during a live dot interaction) to the React value `"interacting"` —
   * a deliberately different spelling from the removed `GlassMaterial` tier
   * of the same era (D6, ADR-0010), which `material_scale.py` bans from
   * `packages/*` source on an unrelated axis (the glass-surface material,
   * not this presentational display enum). See spec.md `## Variants` for the
   * full SwiftUI → React naming rationale.
   *
   * @defaultValue `"automatic"`
   */
  readonly backgroundDisplay?: "always" | "interacting" | "automatic" | "never"

  /** Hide the row when `count === 1` under `indexDisplay="automatic"`. @defaultValue `true` */
  readonly hidesForSinglePage?: boolean

  /** Enables press-drag scrubbing across the dot row. @defaultValue `true` */
  readonly allowsContinuousInteraction?: boolean

  /** Disables the whole control. @defaultValue `false` */
  readonly disabled?: boolean

  /** Base id for the deterministic per-dot ids (`${id}-tab-${i}`). */
  readonly id?: string

  /** Required accessible name (the tablist renders no visible label). */
  readonly "aria-label"?: string

  /** Required accessible name via reference (alternative to `aria-label`). */
  readonly "aria-labelledby"?: string
}

/**
 * PageControl — scaffold stub. Renders a glass-registered, ref-forwarding
 * `role="tablist"` root with no dots and none of the documented ARIA / dot-
 * row / glass-backing behaviour yet (TDD red — see module doc).
 *
 * @param props - See {@link PageControlProps}.
 */
export const PageControl = ({
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PageControlProps): ReactElement => {
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className })

  const setRef: Ref<HTMLDivElement> = (node) => {
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLDivElement | null }).current = node
    }
  }

  return (
    <div
      {...glassAttrs}
      ref={setRef}
      role="tablist"
      aria-orientation="horizontal"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      className={["lq-page-control", glassClassName].filter(Boolean).join(" ")}
    />
  )
}
