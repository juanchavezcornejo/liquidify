"use client"

/**
 * TextLabel — the double-wrap guard for routing a component's label through the
 * {@link Text} typography primitive (ADR-0028).
 *
 * A catalog component renders its own label text through `Text` so it gets
 * correct HIG typography by default. But a label prop is often `ReactNode`: a
 * consumer may pass a plain string *or* their own already-styled `<Text>` /
 * `<Icon>` / element. Wrapping the latter in another `<Text>` would nest a second
 * `.lq-text` and cascade a second font — the anti-pattern every mature library
 * warns against.
 *
 * `TextLabel` resolves this: it wraps a **`string | number`** child in `<Text>`
 * (applying the component's default typography, overridable via the forwarded
 * props), and passes **any React element / fragment / array** through unchanged
 * so the consumer keeps ownership of its typography. `null` / `undefined` /
 * `false` render nothing.
 *
 * @remarks
 * Internal shared helper — not exported from the package entry point. Component
 * call sites supply their HIG default first and spread a consumer `labelProps`
 * last, so an explicit consumer value wins:
 *
 * @example
 * ```tsx
 * <TextLabel className="lq-stepper-label" variant="body" color="primary" {...labelProps}>
 *   {children}
 * </TextLabel>
 * ```
 */
import type { ReactElement } from "react"
import { Text, type TextElement, type TextProps } from "../components/text/text"

/**
 * Props for {@link TextLabel}. The full {@link TextProps} surface (so a call site
 * can set `as` / `className` / the typographic axes) with `children` as the
 * label content to wrap-or-pass-through. Generic over `As` — the
 * {@link TextElement} the internal `Text` renders as — mirroring {@link TextProps}
 * so a caller passing a non-default `as` (Label's own `as` prop is the full
 * {@link TextElement} union) keeps a truthfully narrowed `ref` instead of being
 * clamped to the `"span"` default.
 */
export type TextLabelProps<As extends TextElement = "span"> = TextProps<As>

/**
 * The per-instance typography override seam a component exposes as its
 * `labelProps` (ADR-0028). A closed, token-backed `Pick` of the {@link Text}
 * axes — no `as` / `className` / `children` / `ref`, so it retypes a label
 * without restructuring a component's anatomy. Spread **last** into the internal
 * Text so an explicit consumer value wins over the component's computed default.
 */
export type LabelProps = Pick<
  TextProps,
  "variant" | "weight" | "color" | "tint" | "tracking" | "transform" | "italic" | "lineHeight" | "wrap"
>

/**
 * Wrap a primitive label child in {@link Text}; pass an element child through.
 *
 * @param props - {@link TextLabelProps}. `children` is the label content;
 *   remaining props forward to the internal `Text` when (and only when) a
 *   `string | number` child is wrapped.
 */
export const TextLabel = <As extends TextElement = "span">({
  children,
  ...textProps
}: TextLabelProps<As>): ReactElement | null => {
  // Nothing to render — match React's own falsy-child elision.
  if (children == null || children === false || children === true) return null

  // Primitive content → own the typography via Text.
  if (typeof children === "string" || typeof children === "number") {
    return <Text {...textProps}>{children}</Text>
  }

  // Element / fragment / array → the consumer owns its typography; never
  // re-wrap (no nested .lq-text, no second font cascade).
  return <>{children}</>
}
