"use client"

/**
 * LabeledContent — the leading-label/trailing-value detail row of the
 * `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `LabeledContent` — the canonical "key: value"
 * line inside a settings screen or an info panel ("Version … 2.6.0",
 * "Wi-Fi … Liquid-5G"). Like {@link EmptyState} and `Gauge`, LabeledContent
 * renders **no Liquid Glass material of its own** — a static, glass-free
 * detail row. The obligatory glass engine seam ({@link useGlass}) is still
 * called every render (ADR-0012 D3) but its props are never applied.
 *
 * LabeledContent is **purely presentational and non-interactive**: no
 * gesture, no focus, no controlled/uncontrolled duality. SwiftUI combines
 * the label and content into a single accessible element — realised here as
 * `role="group"` + `aria-labelledby` pointing at the label's `id`.
 *
 * @remarks
 * Spec: LQ-tbd. Geometry and colour resolve entirely through `var(--lq-*)`
 * tokens via the `data-align` attribute selector in `styles.css`; no raw units
 * live in source (ADR-0003). `label` and the resolved trailing content both
 * route through the shared `TextLabel` guard (ADR-0028): a bare
 * `string | number` is wrapped in the internal `Text` primitive with the
 * component's default colour, while any other `ReactNode` passes through
 * unwrapped so the caller keeps ownership of its own typography/icon.
 *
 * @example
 * ```tsx
 * <LabeledContent label="Version" value="2.6.0" />
 * <LabeledContent label="Storage">128 GB</LabeledContent>
 * <LabeledContent label={<><Icon name="dot.radiowaves.right" /> Bluetooth</>} value="On" />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, ReactNode } from "react"
import { useId } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
import { TextLabel } from "../../shared/text-label"
import "../../styles.css"

export type { ControlProps } from "../../liquid-component-props"

/**
 * The cross-axis alignment of the leading label against the trailing slot
 * (§ Variants). `baseline` sits the two on a shared text baseline — the
 * text-on-text "key: value" default. `center` vertically centres them, the
 * settings-row posture when the trailing slot is a control (Toggle/Slider/
 * Picker) taller than one line of text — the behaviour absorbed from the
 * former `Form.Body.Row`.
 */
export type LabeledContentAlign = "baseline" | "center"

/**
 * Props for the {@link LabeledContent} component.
 *
 * Extends {@link ControlProps} (ADR-0023) — no `tint`, no `size`, and no
 * consumer-tunable `material`/`perf`: LabeledContent renders no glass surface,
 * so there is no material for a consumer to tune.
 *
 * @remarks
 * No `onChange` / controlled state: `value`/`children` are **display
 * content**, not controlled state (ADR-0015/0017 do not apply) — they flow
 * one direction (props → render), fully owned by the caller.
 */
export interface LabeledContentProps extends ControlProps {
  /**
   * The leading descriptor (SwiftUI `titleKey:` / `label:`) — the accessible
   * name source. A `string | number` renders through the `TextLabel` guard
   * into an internal `Text` (`color="primary"`); any other `ReactNode` (e.g.
   * an icon+text composite) passes through unwrapped so the caller keeps
   * ownership of its own typography and icon.
   */
  readonly label: ReactNode

  /**
   * The trailing value, as a plain string (SwiftUI `init(_:value:)`).
   * Routed through `TextLabel` (`color="secondary"`). Mutually exclusive
   * with {@link LabeledContentProps.children} — supply exactly one per
   * instance; when both are supplied, `value` wins.
   */
  readonly value?: string

  /**
   * The trailing value, as rich/formatted content (SwiftUI
   * `@ViewBuilder content:`) — a styled `Text`, a formatted date, or any
   * other node. A bare `string | number` child is wrapped `color="secondary"`
   * via `TextLabel`, same as {@link LabeledContentProps.value}; any other
   * `ReactNode` passes through unchanged. Mutually exclusive with `value`.
   */
  readonly children?: ReactNode

  /**
   * Cross-axis alignment of the label against the trailing slot. Leave
   * `"baseline"` (the default) for a text "key: value" row; pass `"center"`
   * to seat a control (Toggle/Slider/Picker) — taller than one text line —
   * against its label, the settings-row posture absorbed from the removed
   * `Form.Body.Row`.
   *
   * @defaultValue `"baseline"`
   */
  readonly align?: LabeledContentAlign
}

/**
 * LabeledContent — the static detail row of `\@liquidify/react`.
 *
 * Renders a single non-interactive `<div role="group">` carrying
 * `aria-labelledby`, pointing at the label's `id`. There is no moving
 * element — LabeledContent is static, like `EmptyState`/`Gauge`; nothing
 * repositions, resizes, or transitions on its own.
 *
 * @param props - See {@link LabeledContentProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called on every render but its props never applied — LabeledContent
 *   renders no glass surface, exactly like `Gauge`/`EmptyState`.
 * - No `tabIndex`: LabeledContent is never part of the tab sequence — a
 *   purely presentational container.
 *
 * @example
 * ```tsx
 * <LabeledContent label="Version" value="2.6.0" />
 * ```
 */
export const LabeledContent = ({
  label,
  value,
  children,
  align = "baseline",
  className,
  ref: forwardedRef,
}: LabeledContentProps): ReactElement => {
  // Engine seam (D3 / glass_required): called every render to satisfy the
  // obligatory-glass contract, but its props are never applied — LabeledContent
  // renders no glass surface, exactly like Gauge/EmptyState.
  useGlass({ material: "clear", perf: "low" })

  const [, setRef] = useForwardedRef<HTMLElement>(forwardedRef)

  const labelId = useId()

  const rootClassName = ["lq-labeled-content", className].filter(Boolean).join(" ")

  // Exactly one of value/children is the contract (spec ## Anatomy); value
  // wins when a caller supplies both.
  const trailingContent = value !== undefined ? value : children

  return (
    // biome-ignore lint/a11y/useSemanticElements: a native <fieldset> carries form-association semantics (a <legend>-named group of form controls) that have nothing to do with a static label/value display row (spec ## Accessibility) — role="group" on a plain <div> is the correct WAI-ARIA primitive here, mirroring Gauge's role="meter" <div> rationale.
    <div ref={setRef} role="group" aria-labelledby={labelId} data-align={align} className={rootClassName}>
      <span id={labelId} className="lq-labeled-content-label">
        <TextLabel color="primary">{label}</TextLabel>
      </span>
      <span className="lq-labeled-content-value">
        <TextLabel color="secondary">{trailingContent}</TextLabel>
      </span>
    </div>
  )
}

LabeledContent.displayName = "LabeledContent"
