"use client"

/**
 * Tooltip — scaffold skeleton (LQ-749).
 *
 * This is the phase-5 SCAFFOLD stub: it exists only so the failing spec suite
 * (`tooltip.test.tsx` / `tooltip.e2e.spec.ts`) has a real module to import and
 * typecheck against. It renders the consumer's `trigger` verbatim and nothing
 * else — no `Popup` composition, no glass panel, no ARIA `describedby`
 * linkage, no hover/focus/delay state machine. The full behaviour described in
 * `spec.md` lands in `/implement`.
 *
 * @remarks
 * Spec: LQ-749 (`spec.md`, DRAFT — design-driven, no simulator reference).
 */
import { useGlass } from "@liquidify/glass"
import { type ReactElement, type ReactNode, useRef } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { useMergedRefs } from "../../shared/merge-refs"

/** Which side of the trigger the panel sits on. See `spec.md` Variants. */
export type TooltipPlacement = "top" | "bottom" | "left" | "right"

/** Cross-axis alignment of the panel against the trigger. */
export type TooltipAlign = "start" | "center" | "end"

/**
 * Props for the {@link Tooltip} component. See `spec.md` for the full
 * SwiftUI `.help(_:)` → React prop mapping.
 */
export interface TooltipProps extends PresentationalProps<HTMLDivElement> {
  /** The tooltip's short text body — mirrors `.help`'s single text argument. */
  readonly label: ReactNode
  /** The anchored trigger element, merged via `Popup.Trigger asChild`. */
  readonly trigger: ReactNode
  /**
   * Which trigger edge the panel sits on (forwarded to `Popup`; caret
   * enabled).
   *
   * @defaultValue `"top"`
   */
  readonly placement?: TooltipPlacement
  /**
   * Cross-axis alignment of the panel against the trigger.
   *
   * @defaultValue `"center"`
   */
  readonly align?: TooltipAlign
  /**
   * Hover-open delay in milliseconds; keyboard focus opens immediately.
   *
   * @defaultValue `--lq-tooltip-delay` (value TBD)
   */
  readonly delay?: number
  /** Controlled open state. */
  readonly open?: boolean
  /**
   * Uncontrolled seed for the open state.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean
  /** Fires with the next boolean on every show/hide path. */
  readonly onOpenChange?: (open: boolean) => void
  /** Accessible name of the panel itself, if needed beyond `aria-describedby`. */
  readonly "aria-label"?: string
  /** Id of the element labelling the panel. */
  readonly "aria-labelledby"?: string
}

/**
 * Tooltip — the glass hover/focus label of `@liquidify/react` (LQ-749).
 *
 * SCAFFOLD STUB: renders only `trigger`. See module doc.
 *
 * @param props - See {@link TooltipProps}.
 */
export const Tooltip = ({ trigger, className, material, perf, ref: forwardedRef }: TooltipProps): ReactElement => {
  // Scaffold stub (LQ-749): the full Popup-composed anatomy (glass panel,
  // caret, `role="tooltip"` + `aria-describedby` linkage, hover/focus/delay
  // state machine) lands in `/implement`. The hidden node below exists only
  // so the inherited surface props (`ref` / `className` / `material` /
  // `perf`) are genuinely consumed ahead of that work, per
  // `public_prop_consumption` / `glass_required` — it never mounts visibly
  // and carries no role.
  const panelRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(panelRef, forwardedRef)
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material, perf })

  return (
    <>
      {trigger}
      <div
        {...glassAttrs}
        ref={mergedRef}
        hidden
        className={["lq-tooltip", glassClassName].filter(Boolean).join(" ")}
      />
    </>
  )
}
