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
 * v1 renders a **placeholder SVG** keyed by `name` (a basic square glyph; a
 * `<rect>` for any name) and is decorative by default (`aria-hidden="true"`).
 * Sizing and stroke derive from `var(--lq-*)` tokens (ADR-0003/0025); the fill
 * is `currentColor`, so a `data-tint`/`color` cascade recolours it. A real glyph
 * library is a follow-up.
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
import type { ReactElement, Ref } from "react"
import type { PresentationalProps } from "./liquid-component-props"
import "./styles.css"

/**
 * Props for the {@link Icon} primitive.
 *
 * Extends {@link PresentationalProps} — the presentational-surface base, the
 * only base permitted to set the glass `material` / `perf` (ADR-0023) — so an
 * icon inherits `className` / `ref` / `asChild` / `tint` plus the material knobs.
 */
export interface IconProps extends PresentationalProps {
  /**
   * The glyph to render, drawn from a small named set (e.g. `"speaker"` /
   * `"speaker.wave"`). v1 renders a placeholder square for every name; an
   * unknown name renders the same `<rect>` placeholder.
   */
  readonly name: string
}

/**
 * Icon — the placeholder glyph primitive of `\@liquidify/react`.
 *
 * Renders an `<svg>` carrying a single `<rect>` placeholder glyph keyed off
 * `name`. Decorative by default (`aria-hidden="true"`); a consumer that needs a
 * standalone, announced icon supplies its own `aria-label` + `role` via the
 * forwarded surface props.
 *
 * @param props - See {@link IconProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Tokens-only (ADR-0003): geometry comes from `--lq-*` via the `.lq-icon` CSS,
 *   the fill is `currentColor`.
 * - TODO: real icon set — v1 is a placeholder glyph for every name.
 *
 * @example
 * ```tsx
 * <Icon name="speaker" tint="blue" />
 * ```
 */
export const Icon = ({ name, tint, className, ref: forwardedRef }: IconProps): ReactElement => {
  return (
    <svg
      ref={forwardedRef as Ref<SVGSVGElement>}
      aria-hidden="true"
      data-icon={name}
      data-tint={tint}
      viewBox="0 0 24 24"
      className={["lq-icon", className].filter(Boolean).join(" ")}
    >
      {/* TODO: real icon set — v1 placeholder glyph (a rounded square) for
          every name; an unknown name renders the same rect. */}
      <rect className="lq-icon-glyph" x="4" y="4" width="16" height="16" rx="4" />
    </svg>
  )
}
