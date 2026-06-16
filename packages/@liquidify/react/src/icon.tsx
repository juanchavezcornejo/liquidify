"use client"

/**
 * Icon — the minimal glyph primitive of the `\@liquidify/react` package.
 *
 * A **presentational** surface (ADR-0023): `IconProps extends PresentationalProps`,
 * so unlike an interactive control an `<Icon>` may pick its glass `material` /
 * `perf` — an icon is a glass-eligible surface, not a control. It is the
 * companion glyph the Slider `bounds` variant flanks its shortened track with
 * (`minIcon` / `maxIcon`), and is exported for general use.
 *
 * @remarks
 * v1 renders a **placeholder glyph** (a rounded square) keyed by `name` through
 * the {@link ICON_GLYPHS} registry. Shipping a real glyph is a one-line, drop-in
 * change: replace that name's placeholder value in the registry with the glyph's
 * SVG inner content — the Icon plumbing, `--lq-*` sizing/stroke tokens
 * (ADR-0003/0025), `currentColor` fill, `data-tint` recolour, and `aria-hidden`
 * decorative default all stay the same. An unregistered name renders the
 * placeholder, so a consumer is never blocked on the set being complete.
 *
 * Lives at the package `src/` root (alongside `slot.tsx`), NOT under
 * `components/<name>/`, so the five-file `component_files` convention does not
 * apply — it is a shared primitive, not a catalogued component.
 *
 * @example
 * ```tsx
 * <Slider aria-label="Volume" variant="bounds"
 *   minIcon={<Icon name="speaker" />} maxIcon={<Icon name="speaker.wave" />} />
 * ```
 */
import type { ReactElement, ReactNode, Ref } from "react"
import type { PresentationalProps } from "./liquid-component-props"
import "./styles.css"

/**
 * The placeholder glyph — a rounded square in the `0 0 24 24` viewBox, filled
 * with `currentColor` via `.lq-icon-glyph`. Stands in for any not-yet-drawn
 * icon. Replace a registry entry below to ship the real glyph.
 */
const PLACEHOLDER_GLYPH: ReactNode = <rect className="lq-icon-glyph" x="4" y="4" width="16" height="16" rx="4" />

/**
 * The named glyph registry — the single place real icons drop in.
 *
 * Each key is a supported {@link IconName}; each value is the `<svg>`'s inner
 * content. v1 maps every name to {@link PLACEHOLDER_GLYPH}; to ship a real icon,
 * replace its value with the glyph's elements, e.g.
 * `"speaker": <path className="lq-icon-glyph" d="M3 9h4l5-5v16l-5-5H3z" />`.
 * Nothing else changes — sizing, colour, and a11y are the Icon's, not the path's.
 *
 * `satisfies` (not a `Record<…>` annotation) so the literal keys survive into
 * {@link IconName}.
 */
const ICON_GLYPHS = {
  speaker: PLACEHOLDER_GLYPH,
  "speaker.wave": PLACEHOLDER_GLYPH,
} satisfies Record<string, ReactNode>

/**
 * A registered glyph name. The `name` prop also accepts any other string — an
 * unregistered name renders the placeholder — but the known names autocomplete.
 */
export type IconName = keyof typeof ICON_GLYPHS

/**
 * Props for the {@link Icon} primitive.
 *
 * Extends {@link PresentationalProps} — the presentational-surface base, the
 * only base permitted to set the glass `material` / `perf` (ADR-0023) — so an
 * icon inherits `className` / `ref` / `asChild` / `tint` plus the material knobs.
 */
export interface IconProps extends PresentationalProps {
  /**
   * The glyph to render. A registered {@link IconName} (`"speaker"` /
   * `"speaker.wave"`) draws that glyph; any other string falls back to the
   * placeholder, so a consumer is never blocked on the set being complete.
   */
  readonly name: IconName | (string & {})
}

/**
 * Icon — the named glyph primitive of `\@liquidify/react`.
 *
 * Renders an `<svg>` whose inner content is looked up from {@link ICON_GLYPHS}
 * by `name`, falling back to the placeholder for an unregistered name.
 * Decorative by default (`aria-hidden="true"`); a consumer that needs a
 * standalone, announced icon supplies its own `aria-label` + `role` via the
 * forwarded surface props.
 *
 * @param props - See {@link IconProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Tokens-only (ADR-0003): geometry comes from `--lq-*` via the `.lq-icon` CSS,
 *   the fill is `currentColor`.
 * - The glyph set is a registry ({@link ICON_GLYPHS}); real icons are a drop-in.
 *
 * @example
 * ```tsx
 * <Icon name="speaker" tint="blue" />
 * ```
 */
export const Icon = ({ name, tint, className, ref: forwardedRef }: IconProps): ReactElement => {
  const glyph = (ICON_GLYPHS as Record<string, ReactNode>)[name] ?? PLACEHOLDER_GLYPH
  return (
    <svg
      ref={forwardedRef as Ref<SVGSVGElement>}
      aria-hidden="true"
      data-icon={name}
      data-tint={tint}
      viewBox="0 0 24 24"
      className={["lq-icon", className].filter(Boolean).join(" ")}
    >
      {glyph}
    </svg>
  )
}
