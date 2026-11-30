"use client"

/**
 * Gauge — the read-only value-within-a-range display of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Gauge(value:label:)` across its
 * `linearCapacity` / `accessoryCircularCapacity` / `accessoryLinear` /
 * `accessoryCircular` `.gaugeStyle(_:)` members: a speedometer, a battery, a
 * load meter. Gauge is **pure display** — there is no gesture, no focus, no
 * edit affordance, and no controlled/uncontrolled duality; a single required
 * `value` prop is fully owned by the caller.
 *
 * Unlike every other control in the catalog, Gauge renders **no Liquid Glass
 * material of its own** — every style is a flat vector arc or bar, joining
 * {@link EmptyState} and `Text` as a plain presentational primitive. It still
 * extends {@link TintableControlProps} (a control base, not
 * `PresentationalProps`), narrowed to `<HTMLDivElement>` (charter §4): no
 * `material` / `perf` (material-less, confirmed by the reference) and no
 * `size` (no `controlSize` reference render exists — does not extend
 * `SizedControlProps`). `tint` is meaningful only on the two **capacity**
 * styles (`linearCapacity`, `accessoryCircularCapacity`) — the two
 * **marker/accessory** styles (`accessoryLinear`, `accessoryCircular`) render
 * monochrome primary always and ignore any `tint`.
 *
 * @remarks
 * Spec: LQ-tbd. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-gauge-style` attribute selectors in
 * `styles.css`; no raw units live in source (ADR-0003). The `--lq-gauge-fraction`
 * custom property — the one value-driven geometry input the CSS reads — is
 * serialized from the sanitized finite fraction for server rendering (the
 * narrowly scoped ADR-0003 runtime-geometry exception).
 *
 * An inverted range (`min > max`) is normalized — `lo = min(min, max)`,
 * `hi = max(min, max)` — before ARIA and the fraction are derived, so
 * `aria-valuemin` never exceeds `aria-valuemax` and the fraction stays finite
 * in `[0, 1]` (audit §7). `labelProps` / `valueProps` (ADR-0028) let a caller
 * override the primary label's / the current-value readout's typography,
 * spread last so an explicit value wins over the computed default.
 *
 * @example
 * ```tsx
 * <Gauge value={0.68} label="Speed" />
 * <Gauge variant="accessoryCircularCapacity" value={0.68} label="CPU" tint="blue" />
 * <Gauge variant="accessoryLinear" value={0.68} label="Load" currentValueLabel="68%" />
 * <Gauge variant="accessoryCircular" min={0} max={220} value={120} label="BPM"
 *   currentValueLabel={120} minimumValueLabel={0} maximumValueLabel={220} />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { AriaAttributes, CSSProperties, ReactElement, ReactNode } from "react"
import { useId, useLayoutEffect, useRef, useState } from "react"
import type { LiquidTintValue, TintableControlProps } from "../../liquid-component-props"
import { requireText } from "../../shared/consumer-text"
import { clampFinite, coerceFinite, finiteRangeFraction } from "../../shared/finite"
import { StatusBar } from "../../shared/status-bar"
import { type LabelProps, TextLabel } from "../../shared/text-label"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/**
 * The `GaugeStyle` vocabulary — the values the {@link GaugeProps.variant} axis
 * accepts, spelled verbatim to SwiftUI's `.gaugeStyle(_:)` members so a Swift
 * developer's mental model transfers directly (the prop rides the library-wide
 * `variant` name; the values stay Apple's). Only the four styles the demo-app
 * exercises ship in v1; SwiftUI's `.automatic` / `.circular` / `.linear` /
 * `.accessoryLinearCapacity` have no live reference render and are deferred.
 */
export type GaugeStyle = "linearCapacity" | "accessoryCircularCapacity" | "accessoryLinear" | "accessoryCircular"

/** The two capacity (filled bar/arc) styles — `tint` is meaningful only here. */
const CAPACITY_STYLES: ReadonlySet<GaugeStyle> = new Set(["linearCapacity", "accessoryCircularCapacity"])

/**
 * Props for the {@link Gauge} component.
 *
 * Extends {@link TintableControlProps}, narrowed to `<HTMLDivElement>`
 * (charter §4) — the tintable interactive-control base — so the surface
 * (`className`), the forwarded `ref` (typed to the concrete `role="meter"`
 * root `<div>` every `variant` shares), and the restricted system-colour
 * `tint` are inherited. As a control Gauge exposes **no** `material` / `perf`
 * (material-less, confirmed by the reference) and **no** `size` (no
 * `controlSize` reference render exists — does not extend
 * {@link SizedControlProps}). It adds the bounded numeric value model
 * (`value`/`min`/`max`) and the four independent label slots SwiftUI's
 * `Gauge` builder exposes.
 *
 * @remarks
 * No `onChange` / `defaultValue`: Gauge has no controlled/uncontrolled
 * duality (ADR-0015/0017 do not apply) — `value` is a one-way display prop
 * fully owned by the caller.
 *
 * `children` role: **none** (charter §8) — Gauge takes structured content
 * only through `label` / `currentValueLabel` / `minimumValueLabel` /
 * `maximumValueLabel`; it declares no `children` prop and renders no
 * `children`.
 */
interface GaugeBaseProps
  extends TintableControlProps<HTMLDivElement>,
    Pick<AriaAttributes, "aria-label" | "aria-valuetext"> {
  /**
   * Explicit formatted accessible value, including units or context.
   * Takes precedence over a plain string/number `currentValueLabel` and lets
   * rich value content provide an equivalent meaningful announcement.
   */
  readonly "aria-valuetext"?: AriaAttributes["aria-valuetext"]

  /**
   * The current value, positioned within `[min, max]`. Out-of-range values
   * are clamped (never extrapolated past the track/arc ends) and the clamped
   * bound — not the raw prop — is what `aria-valuenow` reports.
   */
  readonly value: number

  /**
   * Lower bound of the range (SwiftUI `in: lower...upper`).
   *
   * @defaultValue `0`
   */
  readonly min?: number

  /**
   * Upper bound of the range (SwiftUI `in: lower...upper`).
   *
   * @defaultValue `1`
   */
  readonly max?: number

  /**
   * The primary descriptor (SwiftUI `label: () -> Label`, required) — the
   * accessible name source. Rendered visibly on the two **capacity** styles
   * (above the bar / centred in the ring); folded into the accessible name
   * only (via a visually-hidden node) on the two **marker/accessory** styles,
   * where the reference shows no visible `label` glyph. A string/number
   * renders through the `Text` primitive; a `ReactNode` passes through the
   * `TextLabel` guard unwrapped (ADR-0028).
   *
   * A caller supplying a visually-empty `label` (e.g. a bare tint swatch)
   * **must** also supply an explicit `aria-label` — Gauge does not
   * synthesize a name from `tint` / `variant`.
   */
  readonly label: ReactNode

  /**
   * Per-instance typography override for the primary {@link GaugeProps.label}
   * (ADR-0028, charter §2). Token-backed axes only; spread **last** onto the
   * internal `Text` so an explicit value wins over the component's computed
   * default. Applies to the visible label on `linearCapacity`
   * (`.lq-gauge-label`) and `accessoryCircularCapacity`
   * (`.lq-gauge-ring-label`). Has no effect on the two marker/accessory
   * styles, where `label` renders visually-hidden.
   */
  readonly labelProps?: LabelProps

  /**
   * Formatted current value (SwiftUI `currentValueLabel: () -> View`).
   * Rendered visibly on the two marker/accessory styles (leading the line on
   * `accessoryLinear`, large and centred on `accessoryCircular`); not
   * rendered on the two capacity styles (unexercised by the reference). When
   * its content is a plain `string`/`number`, it also drives
   * `aria-valuetext` so assistive tech announces the formatted value (e.g.
   * `"68%"`) rather than a bare number.
   */
  readonly currentValueLabel?: ReactNode

  /**
   * Per-instance typography override for {@link GaugeProps.currentValueLabel}
   * (charter §2 rule 3). Token-backed axes only; spread **last** onto the
   * internal `Text` so an explicit value wins over the component's computed
   * default. Applies to `accessoryLinear` (`.lq-gauge-current`) and
   * `accessoryCircular` (`.lq-gauge-arc-current`). {@link GaugeProps.minimumValueLabel}
   * / {@link GaugeProps.maximumValueLabel} carry no override seam.
   */
  readonly valueProps?: LabelProps

  /**
   * Lower-bound caption (SwiftUI `minimumValueLabel: () -> View`). Rendered
   * only by `accessoryCircular` in the reference, flanking below
   * {@link GaugeProps.currentValueLabel}.
   */
  readonly minimumValueLabel?: ReactNode

  /**
   * Upper-bound caption (SwiftUI `maximumValueLabel: () -> View`). Same
   * placement rule as {@link GaugeProps.minimumValueLabel}.
   */
  readonly maximumValueLabel?: ReactNode

  /**
   * Visual style — verbatim SwiftUI `.gaugeStyle(_:)` member spelling.
   *
   * @defaultValue `"linearCapacity"`
   */
  readonly variant?: GaugeStyle

  /**
   * System-accent of the capacity fill (SwiftUI `.tint(_:)`), drawn from the
   * restricted {@link LIQUID_COLORS} palette. Meaningful **only** on the two
   * capacity styles (`linearCapacity`, `accessoryCircularCapacity`); the two
   * marker/accessory styles always render monochrome primary and ignore this
   * prop. When omitted on a capacity style, the fill resolves to
   * `--lq-color-accent` (SwiftUI's default, system blue).
   */
  readonly tint?: LiquidTintValue
}

interface GaugeValueTextProps extends GaugeBaseProps {
  readonly "aria-valuetext": string
}
interface GaugeStringValueProps extends GaugeBaseProps {
  readonly currentValueLabel: string
}
export type GaugeProps = GaugeValueTextProps | GaugeStringValueProps

/**
 * Gauge — the glass-free value-within-a-range display of `\@liquidify/react`.
 *
 * Renders a single non-interactive `<div role="meter" data-gauge-style="…">`
 * carrying `aria-valuenow` / `aria-valuemin` / `aria-valuemax` and the
 * accessible name. The moving element — the capacity fill (`linearCapacity`,
 * `accessoryCircularCapacity`) or the tick marker (`accessoryLinear`,
 * `accessoryCircular`) — reads the value-driven `--lq-gauge-fraction` custom
 * property, serialized on the root for server rendering. Every descendant
 * consumes this sanitized geometry through CSS custom-property inheritance.
 *
 * @param props - See {@link GaugeProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - `ref` forwards to this root `<div>`, typed `Ref<HTMLDivElement>` (charter
 *   §4) — every `variant` shares the same concrete element.
 * - Renders no `children` (charter §8) — structured content arrives only via
 *   `label` / `currentValueLabel` / `minimumValueLabel` / `maximumValueLabel`.
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3); Gauge renders no `lq-glass` surface of its own — an entirely flat,
 *   transparent background the diagonal test-stripes show straight through.
 * - No `tabIndex`: Gauge is never part of the tab sequence (WAI-ARIA meter
 *   pattern, "Keyboard Interaction: Not applicable").
 *
 * @example
 * ```tsx
 * <Gauge value={0.68} label="Speed" />
 * ```
 */
export const Gauge = ({
  value,
  min,
  max,
  label,
  labelProps,
  currentValueLabel,
  valueProps,
  minimumValueLabel,
  maximumValueLabel,
  variant = "linearCapacity",
  tint,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-valuetext": ariaValueText,
}: GaugeProps): ReactElement => {
  // Engine seam (D3 / glass_required): Gauge participates in the glass engine
  // lifecycle but renders no surface of its own — like Text. EmptyState is
  // exempt from this seam. Keep the established shared-host lifecycle.
  const { props: glassProps } = useGlass({ material: "clear", perf: "low" })
  const contrastProps = { "data-glass-contrast": glassProps["data-glass-contrast"] }
  const ringRef = useRef<HTMLDivElement>(null)
  const ringLabelRef = useRef<HTMLSpanElement>(null)
  // A separate caption is the safe server/no-JS layout. Center it only when
  // measured content fits the circle; resizing or enlarged text can restore it.
  const [labelOutside, setLabelOutside] = useState(true)
  useLayoutEffect(() => {
    if (variant !== "accessoryCircularCapacity") return
    const ring = ringRef.current
    const text = ringLabelRef.current
    if (!ring || !text) return
    const measure = (): void => {
      const width = ring.getBoundingClientRect().width
      if (width > 0) setLabelOutside(text.getBoundingClientRect().height > width)
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(ring)
    observer.observe(text)
    return () => observer.disconnect()
  }, [variant])

  // Value model: coerce non-finite input, NORMALIZE an inverted range
  // (min > max) by sorting to lo/hi so aria-valuemin <= aria-valuemax always
  // holds and the fraction math never sees a negative span (audit §7
  // B-finding), clamp into [lo, hi] (States — clamped-low / clamped-high),
  // and derive the [0,1] fraction the moving element positions from.
  // aria-valuenow always reports the CLAMPED bound, never the raw
  // out-of-range prop (Acceptance criteria #8).
  const rawLo = coerceFinite(min, 0)
  const rawHi = coerceFinite(max, 1)
  const lo = Math.min(rawLo, rawHi)
  const hi = Math.max(rawLo, rawHi)
  const rawValue = coerceFinite(value, lo)
  const clampedValue = clampFinite(rawValue, lo, hi)
  const fraction = finiteRangeFraction(clampedValue, lo, hi)

  // Serialize the finite [0,1] input so SSR and client rendering paint the
  // same level. Every graphic consumes this one inherited geometry value.

  const isCapacity = CAPACITY_STYLES.has(variant)
  const hasCurrentValue = currentValueLabel !== undefined
  const hasMin = minimumValueLabel !== undefined
  const hasMax = maximumValueLabel !== undefined

  // aria-valuetext only when the content is a plain string/number the DOM can
  // stringify verbatim — a complex ReactNode's rendered text is not something
  // this component should try to extract (the caller owns that formatting).
  const currentValueText = requireText(
    ariaValueText ?? (typeof currentValueLabel === "string" ? currentValueLabel : undefined),
    "Gauge.aria-valuetext or string currentValueLabel",
  )

  const labelId = useId()
  const currentValueId = useId()

  // Accessible name: capacity styles reference the one visible label node;
  // marker/accessory styles combine the (visually-hidden) label with the
  // visible currentValueLabel, so "Load" + "68%" reads together (spec's
  // "Load, 68%" a11y-tree transcription). An explicit `aria-label` always
  // wins — the escape hatch for a visually-empty `label` (Tint palette).
  const labelledbyIds = isCapacity
    ? labelId
    : [labelId, hasCurrentValue ? currentValueId : undefined].filter((id): id is string => id !== undefined).join(" ")
  const resolvedAriaLabelledby = ariaLabel === undefined ? labelledbyIds : undefined

  return (
    // biome-ignore lint/a11y/useSemanticElements: a native <meter> renders a single horizontal bar and cannot express the ring/arc geometries three of the four variant values require (spec ## Anatomy) — one consistent role-bearing <div> root is used across all four styles instead of switching HTML tags, mirroring Slider's role="slider" <div> rationale.
    <div
      ref={forwardedRef}
      role="meter"
      aria-valuenow={clampedValue}
      aria-valuemin={lo}
      aria-valuemax={hi}
      aria-valuetext={currentValueText}
      aria-label={ariaLabel}
      aria-labelledby={resolvedAriaLabelledby}
      data-gauge-style={variant}
      data-tint={isCapacity ? tint : undefined}
      {...contrastProps}
      className={["lq-gauge", className].filter(Boolean).join(" ")}
      style={{ "--lq-gauge-fraction": fraction } as CSSProperties}
    >
      {variant === "linearCapacity" ? (
        <>
          <span id={labelId} className="lq-gauge-label">
            <TextLabel variant="body" color="primary" {...labelProps}>
              {label}
            </TextLabel>
          </span>
          <StatusBar className="lq-gauge-track" railClassName="lq-gauge-rail" fillClassName="lq-gauge-fill" />
        </>
      ) : null}

      {variant === "accessoryCircularCapacity" ? (
        <div ref={ringRef} className="lq-gauge-ring" data-label-layout={labelOutside ? "outside" : "inside"}>
          <span className="lq-gauge-ring-graphic">
            <span className="lq-gauge-ring-track" />
            <span className="lq-gauge-ring-fill" />
          </span>
          <span ref={ringLabelRef} id={labelId} className="lq-gauge-ring-label">
            <TextLabel variant="title2" weight="regular" color="primary" {...labelProps}>
              {label}
            </TextLabel>
          </span>
        </div>
      ) : null}

      {variant === "accessoryLinear" ? (
        <>
          <span id={labelId} className="lq-gauge-visually-hidden">
            <TextLabel>{label}</TextLabel>
          </span>
          {hasCurrentValue ? (
            <span id={currentValueId} className="lq-gauge-current">
              <TextLabel variant="body" color="primary" {...valueProps}>
                {currentValueLabel}
              </TextLabel>
            </span>
          ) : null}
          <div className="lq-gauge-line-track">
            <span className="lq-gauge-tick" />
          </div>
        </>
      ) : null}

      {variant === "accessoryCircular" ? (
        <>
          <span id={labelId} className="lq-gauge-visually-hidden">
            <TextLabel>{label}</TextLabel>
          </span>
          <div className="lq-gauge-arc">
            {/* The notch wrapper exists only to carry the thumb-hole mask: one
                mask LAYER per element, because a second layer on the track
                crashes the WebKit renderer once a page holds several gauges
                (see the .lq-gauge-arc-notch note in styles.css). Nesting the
                two masks intersects them exactly as mask-composite did. */}
            <span className="lq-gauge-arc-notch">
              <span className="lq-gauge-arc-track" />
            </span>
            <span className="lq-gauge-arc-tick" />
            {hasCurrentValue ? (
              <span id={currentValueId} className="lq-gauge-arc-current">
                <TextLabel variant="title2" weight="regular" color="primary" {...valueProps}>
                  {currentValueLabel}
                </TextLabel>
              </span>
            ) : null}
          </div>
          {hasMin || hasMax ? (
            <div className="lq-gauge-bounds">
              {hasMin ? (
                <span className="lq-gauge-arc-min">
                  <TextLabel variant="caption" color="primary">
                    {minimumValueLabel}
                  </TextLabel>
                </span>
              ) : null}
              {hasMax ? (
                <span className="lq-gauge-arc-max">
                  <TextLabel variant="caption" color="primary">
                    {maximumValueLabel}
                  </TextLabel>
                </span>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
      <span className="lq-gauge-forced-value" aria-hidden="true">
        {currentValueText}
      </span>
    </div>
  )
}
