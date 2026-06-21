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
import { type AriaAttributes, type ReactElement, type ReactNode, useEffect, useRef } from "react"
import type { LiquidColor, SizedControlProps } from "../../liquid-component-props"
import type { Size } from "../../sizing"
import "../../styles.css"
import { Track } from "../../track"

export type { LiquidColor } from "../../liquid-component-props"
export type { Size } from "../../sizing"

/**
 * The size subset supported by the circular spinner (spec § Sizes).
 * `mini` and `xlarge` are intentionally excluded — the demo's `SizeSweep`
 * signals Apple does not visually differentiate them for this control.
 */
export type ProgressIndicatorSize = Extract<Size, "small" | "regular" | "large">

/**
 * Props for the {@link ProgressIndicator} component.
 *
 * Extends {@link SizedControlProps} — the sized interactive-control base — so
 * the surface (`className`), the forwarded `ref`, `asChild`, and `size` are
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
export interface ProgressIndicatorProps
  extends SizedControlProps,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Display variant — `"circular"` renders the spoked spinner; `"linear"` renders
   * the horizontal pill track + fill. When omitted, the variant resolves by `value`
   * presence: `undefined` → `"circular"`, number → `"linear"` (the SwiftUI
   * `.progressViewStyle(.automatic)` analogue).
   *
   * An explicit `variant` overrides the auto-resolution.
   */
  readonly variant?: "circular" | "linear"

  /**
   * Fractional progress value in `[0, 1]`. When omitted (`undefined`) the
   * indicator is **indeterminate** — the spinner rotates or the bar shimmers
   * with no fill fraction. When set, the indicator is **determinate** — the fill
   * encodes the fraction. Out-of-range values are clamped silently.
   *
   * This is a **one-way display prop**: `ProgressIndicator` reads it but never
   * calls back with a new value.
   */
  readonly value?: number

  /**
   * Optional visible label rendered as a sibling `<span>` to the spinner or
   * bar, styled with the secondary-label token. The SwiftUI `ProgressView("Loading")`
   * / `{ Text("…") }` analogue — the indicator's text content.
   */
  readonly children?: ReactNode

  /**
   * Size of the circular spinner, drawn from the subset `"small" | "regular" | "large"`.
   * The linear bar has a fixed geometry (Apple ships a single bar height) — the
   * `size` prop applies **only to the circular variant**.
   *
   * @defaultValue `"regular"`
   */
  readonly size?: ProgressIndicatorSize

  /**
   * System-accent of the determinate fill and the spinner arc — drawn from the
   * restricted {@link LIQUID_COLORS} palette and applied via the `data-tint`
   * attribute selector in CSS (ADR-0024). Per Apple HIG the linear bar fill is
   * system blue by default.
   *
   * @defaultValue `"blue"`
   */
  readonly tint?: LiquidColor
}

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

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
 * - The fill width is written to `--lq-progress-fill-w` on the root element via
 *   `useEffect` + `style.setProperty` — the only way to pass a dynamic percentage
 *   to CSS without a banned inline-style prop (ADR-0003 carve-out requires
 *   var(--lq-*) values; a percentage is not a token reference).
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
  size = "regular",
  tint = "blue",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: ProgressIndicatorProps): ReactElement => {
  // Resolve the variant: explicit > auto-by-value
  const resolvedVariant = variant ?? (value !== undefined ? "linear" : "circular")

  // Clamp and scale the value to 0–100 for aria-valuenow
  const isDeterminate = value !== undefined
  const clamped = isDeterminate ? clamp(value, 0, 1) : 0
  const ariaValueNow = isDeterminate ? Math.round(clamped * 100) : undefined
  const fillWPct = isDeterminate ? `${Math.round(clamped * 100)}%` : null

  const rootRef = useRef<HTMLDivElement>(null)

  const setRef = (node: HTMLDivElement | null): void => {
    rootRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  // Write the fill width to a CSS custom property on the root element so the
  // CSS fill <span> (`.lq-progress-fill`) can read the --lq-progress-fill-w
  // local custom property. Using setProperty avoids an inline style prop
  // with a non-token percentage value (ADR-0003).
  useEffect(() => {
    const el = rootRef.current
    if (el === null) return
    if (fillWPct !== null) {
      el.style.setProperty("--lq-progress-fill-w", fillWPct)
    } else {
      el.style.removeProperty("--lq-progress-fill-w")
    }
  }, [fillWPct])

  return (
    <div
      ref={setRef}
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
          {Array.from({ length: 12 }, (_, i) => {
            const deg = i * 30
            // Exponential falloff: the leading spoke (i=11) is at full opacity
            // (--lq-progress-spinner-active-opacity ≈ 1) while trailing spokes
            // fade rapidly toward the minimum (--lq-progress-spinner-inactive-opacity
            // ≈ 0.08). Squaring the linear fraction (i+1)/12 gives a steeper
            // fade matching the iOS CAReplicatorLayer spoke-fade depth: spoke 0
            // ≈ 0.01, spoke 11 = 1.0 (12:1 ratio collapses to ~100:1 perceived
            // contrast, matching the pronounced falloff in the iOS sim reference
            // refs/sim/progress-indicator/light/sizes-circular--small-regular-large.png).
            const t = (i + 1) / 12
            const opacity = (t * t).toFixed(3)
            return (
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
            )
          })}
        </svg>
      ) : null}
      {/* One label render, ordered by the flex-column DOM sequence:
          - circular: the spinner is rendered FIRST, so the label lands BELOW it
            (SwiftUI `ProgressView("Loading")` — label under the spinner).
          - linear: the label is rendered BEFORE the Track, so it lands ABOVE the
            bar (SwiftUI `ProgressView(value:) { Text("…%") }` — label over the bar).
          The shared <Text>-equivalent uses the default body font size (styles.css). */}
      {children !== undefined ? <span className="lq-progress-label">{children}</span> : null}
      {resolvedVariant === "linear" ? (
        /* The bar reuses the shared <Track> (the Slider rail minus the thumb):
           a pill groove + a tinted fill whose width reads --lq-progress-fill-w
           (set on the root by the useEffect above). No knob — the bar is a
           status display, not an input. */
        <Track className="lq-progress-track" railClassName="lq-progress-rail" fillClassName="lq-progress-fill" />
      ) : null}
    </div>
  )
}
