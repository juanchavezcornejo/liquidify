"use client"

/**
 * Text — the typography primitive of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Text` styled with `.font(_:)`, `.fontWeight(_:)`,
 * and `.foregroundStyle(_:)`: a polymorphic element that renders content on
 * Apple's Dynamic Type ramp. The primary axis is {@link TextProps.variant} — the
 * eleven `Font.TextStyle` ramps (`largeTitle … caption2`), each resolving a
 * `--lq-font-size-* / --lq-line-height-* / --lq-letter-spacing-*` token trio via
 * a `data-variant` selector. Orthogonal axes refine the render:
 * {@link TextProps.weight}, {@link TextProps.color}, {@link TextProps.tint}, and
 * {@link TextProps.italic}; {@link TextProps.as} chooses the rendered element so
 * the type carries the right HTML semantics.
 *
 * Unlike every other catalog component, Text carries **no glass material** — text
 * sits *on* glass surfaces, it is not made *of* glass. It extends
 * {@link ControlProps} (so it inherits `className` + `ref`) and exposes **no**
 * `material` / `perf` / `size`. It calls the {@link useGlass} engine seam so it
 * participates in the engine lifecycle (glass is obligatory under D3), but
 * deliberately does not apply the `lq-glass` surface class — so no
 * `backdrop-filter` ever renders behind type.
 *
 * @remarks
 * Geometry, weight, and colour resolve entirely through `var(--lq-*)` tokens via
 * `data-*` attribute selectors in `styles.css`; no raw units live in source
 * (ADR-0003).
 *
 * @example
 * ```tsx
 * <Text as="h1" variant="largeTitle" weight="bold">Welcome</Text>
 * <Text variant="footnote" color="secondary">Last synced just now</Text>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { ElementType, ReactElement, ReactNode, Ref } from "react"
import type { ControlProps, LiquidColor } from "../../liquid-component-props"
import "../../styles.css"

export type { ControlProps, LiquidColor } from "../../liquid-component-props"

/**
 * The SwiftUI `Font.TextStyle` ramp — Text's primary typographic axis. Each
 * value maps 1:1 to a `--lq-font-size-* / --lq-line-height-* / --lq-letter-spacing-*`
 * token trio (`title → title1` and `caption → caption1` are the only non-identity
 * names, matching the numbered iOS tokens).
 */
export type TextStyle =
  | "largeTitle"
  | "title"
  | "title2"
  | "title3"
  | "headline"
  | "subheadline"
  | "body"
  | "callout"
  | "footnote"
  | "caption"
  | "caption2"

/** The SwiftUI `Font.Weight` steps — resolved to `--lq-font-weight-*` via `data-weight`. */
export type TextWeight =
  | "ultraLight"
  | "thin"
  | "light"
  | "regular"
  | "medium"
  | "semibold"
  | "bold"
  | "heavy"
  | "black"

/**
 * The Apple label-colour hierarchy (SwiftUI `.foregroundStyle(.secondary)` etc.) —
 * `primary` / `secondary` / `tertiary` / `quaternary` map to the
 * `--lq-color-label-*` token pairs (de-emphasis increases down the scale).
 */
export type TextColor = "primary" | "secondary" | "tertiary" | "quaternary"

/**
 * Named line-height (leading) scale — the SwiftUI `.lineSpacing(_:)` analogue.
 * Maps to `--lq-line-height-*`; overrides the variant's baked leading.
 */
export type TextLineHeight = "tight" | "standard" | "relaxed" | "loose"

/**
 * Named letter-spacing (tracking) scale — the SwiftUI `.tracking(_:)` analogue.
 * Maps to `--lq-letter-spacing-*`; overrides the variant's baked tracking.
 */
export type TextTracking = "tight" | "standard" | "wide"

/** Text case — the SwiftUI `.textCase(_:)` analogue; maps to CSS `text-transform`. */
export type TextTransform = "uppercase" | "lowercase" | "capitalize"

/**
 * Wrapping / truncation behaviour — `nowrap` (single line), `balance` / `pretty`
 * (CSS `text-wrap`), or `breakWord` (break long unbreakable strings).
 */
export type TextWrap = "nowrap" | "balance" | "pretty" | "breakWord"

/** The HTML element Text may render as — span-default, the inline/block typographic set. */
export type TextElement = "span" | "div" | "p" | "b" | "strong" | "i" | "em" | "pre" | "code" | "sup" | "sub"

/**
 * Props for the {@link Text} component.
 *
 * Extends {@link ControlProps} — the plain (tint-free, non-sized) base — so the
 * overridable surface `className` and the forwarded `ref` are inherited. As a
 * presentational primitive Text exposes **no** `material` / `perf` (it renders no
 * glass surface) and **no** `size` (its scale is the {@link TextProps.variant}
 * ramp, not the geometry scale). It re-declares its own `tint` as a
 * {@link LiquidColor} system hue (a colour, not a control accent).
 */
export interface TextProps extends ControlProps {
  /** The content to render with the resolved typography. */
  readonly children?: ReactNode

  /**
   * The Apple Dynamic Type style — the primary typographic axis (SwiftUI
   * `Font.TextStyle`). Resolves size + line-height + letter-spacing together via
   * the `data-variant` selector.
   *
   * @defaultValue `"body"`
   */
  readonly variant?: TextStyle

  /**
   * Font weight (SwiftUI `Font.Weight`), resolved to `--lq-font-weight-*` via
   * `data-weight`. When omitted, the weight baked into {@link TextProps.variant}
   * applies (e.g. `headline` is semibold); an explicit value overrides it.
   */
  readonly weight?: TextWeight

  /**
   * Apple label-colour hierarchy — `"primary"` (default), `"secondary"`,
   * `"tertiary"`, or `"quaternary"` (increasing de-emphasis) — or `"inherit"`
   * to take the colour of the surrounding host. Theme-aware via `light-dark()`;
   * the `-ic` increased-contrast variants apply automatically through the token
   * cascade. Ignored when {@link TextProps.tint} is set.
   *
   * `"inherit"` is the seam for a Text nested inside a colour-bearing element
   * (an accent picker trigger, a state-recoloured toggle-button label): it emits
   * `data-color="inherit"` so the type inherits the host's colour instead of
   * forcing a label-hierarchy colour (ADR-0028).
   *
   * @defaultValue `"primary"`
   */
  readonly color?: TextColor | "inherit"

  /**
   * Line height — a named leading scale (the SwiftUI `.lineSpacing(_:)` analogue).
   * Overrides the variant's baked line-height via `data-leading` →
   * `--lq-line-height-*`. When omitted, the variant's own leading applies.
   */
  readonly lineHeight?: TextLineHeight

  /**
   * Letter-spacing — a named tracking scale (the SwiftUI `.tracking(_:)` analogue).
   * Overrides the variant's baked tracking via `data-tracking` →
   * `--lq-letter-spacing-*`. When omitted, the variant's own tracking applies.
   */
  readonly tracking?: TextTracking

  /**
   * Text case — the SwiftUI `.textCase(_:)` analogue; CSS `text-transform` via
   * `data-transform`. When omitted, the text renders as authored.
   */
  readonly transform?: TextTransform

  /**
   * Wrapping behaviour via `data-wrap`: `"nowrap"` (single line), `"balance"` /
   * `"pretty"` (CSS `text-wrap`), or `"breakWord"` (break long unbreakable
   * strings). When omitted, text wraps normally.
   */
  readonly wrap?: TextWrap

  /**
   * Optional system-colour text — the SwiftUI `.foregroundStyle(Color.<hue>)`
   * analogue, drawn from the restricted thirteen-hue {@link LiquidColor} palette
   * and resolved via the shared `[data-tint]` → `--lq-tint-current` map. When set,
   * it overrides {@link TextProps.color}.
   */
  readonly tint?: LiquidColor

  /**
   * Italic styling (SwiftUI `.italic()`) — `font-style: italic` via `data-italic`.
   *
   * @defaultValue `false`
   */
  readonly italic?: boolean

  /**
   * The rendered HTML element — polymorphic over the inline/block typographic
   * set, so Text carries the right semantics (`<p>`, `<strong>`, `<code>`, …).
   *
   * @defaultValue `"span"`
   */
  readonly as?: TextElement

  /** Forwarded ref to the rendered element. */
  readonly ref?: Ref<HTMLElement>
}

/**
 * Text — the polymorphic typography primitive of `\@liquidify/react`.
 *
 * Renders {@link TextProps.as} (default `<span>`) carrying the `lq-text` class and
 * the resolved `data-variant` / `data-weight` / `data-color` / `data-tint` /
 * `data-italic` styling hooks. All typography resolves from `--lq-*` tokens in
 * CSS; the component computes no geometry in JS.
 *
 * @param props - See {@link TextProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (D3); Text
 *   renders plain type and never applies the `lq-glass` surface.
 *
 * @example
 * ```tsx
 * <Text variant="title" weight="bold">Settings</Text>
 * ```
 */
export const Text = ({
  children,
  variant = "body",
  weight,
  color = "primary",
  tint,
  italic = false,
  lineHeight,
  tracking,
  transform,
  wrap,
  as,
  className,
  ref: forwardedRef,
}: TextProps): ReactElement => {
  // Engine seam (D3 / glass_required): Text participates in the glass engine
  // lifecycle — the shared SVG filter host mounts — but renders PLAIN type, so
  // the `lq-glass` surface class and its backdrop-filter are intentionally not
  // applied. material "clear" / perf "low" keep the seam cheap and inert.
  useGlass({ material: "clear", perf: "low" })

  const Tag = (as ?? "span") as ElementType

  return (
    <Tag
      ref={forwardedRef}
      data-variant={variant}
      data-weight={weight}
      // `tint` wins over `color`: when a system hue is set the label-colour hook
      // is omitted so `--lq-tint-current` drives the colour unopposed.
      data-color={tint === undefined ? color : undefined}
      data-tint={tint}
      data-italic={italic || undefined}
      data-leading={lineHeight}
      data-tracking={tracking}
      data-transform={transform}
      data-wrap={wrap}
      className={["lq-text", className].filter(Boolean).join(" ")}
    >
      {children}
    </Tag>
  )
}
