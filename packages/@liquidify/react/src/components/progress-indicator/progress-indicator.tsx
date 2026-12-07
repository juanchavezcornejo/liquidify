"use client"

/**
 * ProgressIndicator — the read-only status display of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `ProgressView` with `.progressViewStyle(.circular)`
 * (indeterminate spinner) and `.progressViewStyle(.linear)` (determinate bar),
 * rendering Apple's Liquid Glass material context with SwiftUI-grade fidelity
 * across iOS 26, iPadOS 26, and macOS 26.
 *
 * Unlike Toggle and Slider, ProgressIndicator is **non-interactive** — no focused
 * state, no pressed state, no controlled triad. The `value` prop is a one-way
 * display input. The indicator carries **no glass material** of its own; the glass
 * is the surrounding section card.
 *
 * Two visual forms mirror SwiftUI's `ProgressView` overloads:
 * - **Circular** (indeterminate spinner) — a CSS-animated ring that rotates
 *   continuously, signalling ongoing work of unknown duration.
 * - **Linear** (determinate bar) — a rounded horizontal track whose fill width
 *   encodes a `0…1` fraction, signalling measurable completion.
 *
 * @remarks
 * Spec: LQ-710. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * // Indeterminate circular spinner
 * <ProgressIndicator aria-label="Loading" />
 *
 * // Determinate linear bar at 60%
 * <ProgressIndicator aria-label="Uploading" value={0.6} tint="blue" />
 * ```
 */
import type { AriaAttributes, ReactElement, ReactNode } from "react"
import type { LiquidTintValue, SizedControlProps } from "../../liquid-component-props"
import { requireAccessibleName } from "../../shared/consumer-text"
import { clampFinite } from "../../shared/finite"
import { StatusBar } from "../../shared/status-bar"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import type { Size } from "../../sizing"

export type { LiquidColor, LiquidTintValue } from "../../liquid-component-props"
export type { Size } from "../../sizing"

/**
 * The 12 radial spoke descriptors for the circular spinner SVG — one per 30°
 * step, each carrying its pre-computed opacity. Static geometry, hoisted to a
 * module-level constant so it is computed once at module-eval time rather than
 * recomputed via `Array.from` on every render (spec-drift audit nit).
 *
 * Exponential falloff: the leading spoke (`i = 11`) is at full opacity (1.0)
 * while trailing spokes fade rapidly toward the minimum (spoke 0 ≈ 0.007).
 * Squaring the linear fraction `(i + 1) / 12` gives a steeper fade matching
 * the iOS `CAReplicatorLayer` spoke-fade depth: spoke 0 ≈ 0.01, spoke 11 =
 * 1.0 (12:1 ratio collapses to ~100:1 perceived contrast, matching the
 * pronounced falloff in the iOS sim reference
 * refs/sim/progress-indicator/light/sizes-circular--small-regular-large.png).
 */
const SPOKES: ReadonlyArray<{ readonly deg: number; readonly opacity: string }> = /* @__PURE__ */ Array.from(
  { length: 12 },
  (_, i) => {
    const t = (i + 1) / 12
    return { deg: i * 30, opacity: (t * t).toFixed(3) }
  },
)

/**
 * The size subset supported by the circular spinner (spec § Sizes).
 * `mini` and `xlarge` are intentionally excluded — the demo's `SizeSweep`
 * signals Apple does not visually differentiate them for this control.
 */
export type ProgressIndicatorSize = Extract<Size, "small" | "regular" | "large">

/**
 * Props for the {@link ProgressIndicator} component.
 *
 * Extends {@link SizedControlProps}, narrowed to `HTMLDivElement` — the
 * charter §4 rule that a component with a fixed (non-polymorphic) root
 * instantiates the concrete element instead of leaving every consumer with a
 * widened `Ref<HTMLElement>`. `ProgressIndicator`'s DOM root is always a
 * `<div role="progressbar">`, so `ref` narrows to `Ref<HTMLDivElement>`. The
 * surface (`className`), the forwarded `ref`, and `size` are
 * inherited. The `size` prop is narrowed to `ProgressIndicatorSize`
 * (`"small" | "regular" | "large"`). A tintable display prop `tint` is added
 * (ADR-0024). The `controlled_props` checker is satisfied vacuously — there is
 * no interactive `value`+`onChange` pair; `value` is a one-way display input.
 *
 * @remarks
 * - No `material` / `perf` — ProgressIndicator carries no glass of its own.
 * - No `disabled` — a status display is not interactive.
 * - No `onChange` — `value` is read-only from the component's perspective.
 */
interface ProgressIndicatorBaseProps
  extends SizedControlProps<HTMLDivElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Selects a circular spinner or a linear track. Only the linear track can display determinate progress.
   * @defaultValue - With value → "linear"
   * - Without value → "circular"
   */
  readonly variant?: "circular" | "linear"

  /**
   * A finite value fills the linear indicator from 0 to 1, clamping out-of-range values. Omitted or nonfinite values leave a linear indicator indeterminate, and circular indicators always remain indeterminate.
   */
  readonly value?: number

  /**
   * Optional visible label rendered as a sibling `<span>` to the spinner or
   * bar, styled with the secondary-label token. The SwiftUI `ProgressView("Loading")`
   * / `{ Text("…") }` analogue — the indicator's text content.
   * Visible content does not automatically name the progressbar. Supply
   * `aria-label`, or `aria-labelledby` pointing to caller-owned label IDs.
   * Rich content passes through unchanged; the component does not add an ID
   * or a wrapper around it.
   */
  readonly children?: ReactNode

  /**
   * Adjusts the typography of the visible text label.
   */
  readonly labelProps?: LabelProps

  /**
   * Sets the size of the circular spinner. The linear bar has a fixed height.
   * @defaultValue `"regular"`
   */
  readonly size?: ProgressIndicatorSize

  /**
   * Sets the linear fill color, including the moving segment during indeterminate progress. The circular spinner stays neutral.
   * @defaultValue `"blue"`
   */
  readonly tint?: LiquidTintValue
}

interface ProgressIndicatorLabelProps extends ProgressIndicatorBaseProps {
  readonly "aria-label": string
}
interface ProgressIndicatorReferenceProps extends ProgressIndicatorBaseProps {
  readonly "aria-labelledby": string
}
export type ProgressIndicatorProps = ProgressIndicatorLabelProps | ProgressIndicatorReferenceProps

/**
 * ProgressIndicator — the glass-free status display of `\@liquidify/react`.
 *
 * Non-interactive. Renders either a CSS-animated circular spinner (indeterminate)
 * or a horizontal track + fill (determinate). Neither is a glass surface — the
 * glass is the surrounding section card. `value` is a one-way display input;
 * there is no `onChange` or controlled triad.
 *
 * @param props - See {@link ProgressIndicatorProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). No `useGlass` — this component carries no
 *   glass material.
 * - Fill width is delegated to `StatusBar` via the `value` prop — the
 *   `--lq-sb-fill-w` CSS custom property is written there (ADR-0003 carve-out).
 *
 * @example
 * ```tsx
 * <ProgressIndicator aria-label="Loading" />
 * <ProgressIndicator aria-label="Upload" value={0.6} tint="orange">60%</ProgressIndicator>
 * ```
 */
export const ProgressIndicator = ({
  variant,
  value,
  children,
  labelProps,
  size = "regular",
  tint = "blue",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: ProgressIndicatorProps): ReactElement => {
  requireAccessibleName(ariaLabel, ariaLabelledby, "ProgressIndicator")
  // Resolve the variant: explicit > auto-by-value
  const resolvedVariant = variant ?? (value !== undefined ? "linear" : "circular")

  // variant="circular" is ALWAYS indeterminate (audit §7 P2 CONFIRMED) — a
  // determinate ARIA state over a perpetually-spinning visual made ARIA and
  // the eyes disagree. Determinacy is scoped to variant="linear" only. A
  // non-finite value (NaN/±Infinity) also degrades to indeterminate rather
  // than rendering aria-valuenow="NaN" / a NaN fill width (A9).
  const isDeterminate = resolvedVariant === "linear" && value !== undefined && Number.isFinite(value)
  const clamped = isDeterminate ? clampFinite(value, 0, 1) : 0
  const ariaValueNow = isDeterminate ? Math.round(clamped * 100) : undefined

  return (
    <div
      ref={forwardedRef}
      role="progressbar"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-valuenow={ariaValueNow}
      aria-valuemin={isDeterminate ? 0 : undefined}
      aria-valuemax={isDeterminate ? 100 : undefined}
      data-state={isDeterminate ? "determinate" : "indeterminate"}
      data-variant={resolvedVariant}
      data-size={size}
      data-tint={tint}
      className={["lq-progress", className].filter(Boolean).join(" ")}
    >
      {resolvedVariant === "circular" ? (
        /* SVG spoked spinner — 12 radial tick marks at 30° intervals, each
           with decreasing opacity from the "head" (spoke 0 = brightest) to
           the "tail" (spoke 11 = most transparent). CSS rotation animates
           the whole SVG so the bright head appears to sweep clockwise,
           matching the iOS CAReplicatorLayer spoke-fade pattern exactly.
           The SVG is sized by the --lq-progress-spinner-d CSS custom prop
           (resolved via [data-size] attribute selectors in styles.css). */
        <svg aria-hidden="true" className="lq-progress-spinner" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          {SPOKES.map(({ deg, opacity }) => (
            <rect
              key={deg}
              x="11"
              y="3"
              width="2"
              height="5"
              rx="1"
              fill="currentColor"
              opacity={opacity}
              transform={`rotate(${deg} 12 12)`}
            />
          ))}
        </svg>
      ) : null}
      {/* One label render, ordered by the flex-column DOM sequence:
          - circular: the spinner is rendered FIRST, so the label lands BELOW it
            (SwiftUI `ProgressView("Loading")` — label under the spinner).
          - linear: the label is rendered BEFORE the Track, so it lands ABOVE the
            bar (SwiftUI `ProgressView(value:) { Text("…%") }` — label over the bar).
          The label renders through the Text primitive: body size, secondary colour
          on the circular spinner, primary colour over the linear bar (ADR-0028). */}
      <TextLabel
        className="lq-progress-label"
        variant="body"
        color={resolvedVariant === "linear" ? "primary" : "secondary"}
        {...labelProps}
      >
        {children}
      </TextLabel>
      {resolvedVariant === "linear" ? (
        /* StatusBar serializes the finite fraction on its decorative fill span
           for the first server paint. Unknown values use the CSS-driven
           indeterminate segment. Track and Slider's engine-driven path stay
           unchanged; the bar remains a read-only status display. */
        <StatusBar
          value={value}
          className="lq-progress-track"
          railClassName="lq-progress-rail"
          fillClassName="lq-progress-fill"
        />
      ) : null}
    </div>
  )
}
