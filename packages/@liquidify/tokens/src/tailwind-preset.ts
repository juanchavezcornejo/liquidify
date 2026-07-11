/**
 * LQ-526 · Tailwind preset for the liquidify design tokens.
 *
 * A plain, Tailwind-neutral object (no `tailwindcss` import, no plugins or
 * functions) that maps Tailwind theme keys to the library's `--lq-*` CSS
 * custom properties. Consumers spread it into `presets: [liquidifyPreset]` so
 * `bg-fg-primary`, `p-4`, `rounded-pill`, `font-sans`, `text-body`, etc. resolve
 * to the same tokens the components use — one source of truth, no Tailwind
 * dependency in the library itself (ADR-0003).
 *
 * The values are `var(--lq-*)` references, so they inherit the active platform
 * variant and `<Theme>` scheme at runtime; `label` is the theme-aware text
 * colour (LQ-533) composed via `light-dark()`.
 */

const SPACE_STEPS = [1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64] as const
const RADII = ["4", "6", "8", "10", "14", "22", "pill"] as const
const FONT_SIZES = [
  "caption2",
  "caption1",
  "footnote",
  "subheadline",
  "callout",
  "body",
  "headline",
  "title3",
  "title2",
  "title1",
  "large-title",
] as const

const spacing: Record<string, string> = Object.fromEntries(SPACE_STEPS.map((n) => [String(n), `var(--lq-space-${n})`]))
const borderRadius: Record<string, string> = Object.fromEntries(RADII.map((r) => [r, `var(--lq-radius-${r})`]))
const fontSize: Record<string, string> = Object.fromEntries(FONT_SIZES.map((f) => [f, `var(--lq-font-size-${f})`]))

export const liquidifyPreset = {
  theme: {
    extend: {
      colors: {
        "bg-primary": "var(--lq-color-bg-primary)",
        "bg-secondary": "var(--lq-color-bg-secondary)",
        "bg-tertiary": "var(--lq-color-bg-tertiary)",
        "fg-primary": "var(--lq-color-fg-primary)",
        "fg-secondary": "var(--lq-color-fg-secondary)",
        accent: "var(--lq-color-accent)",
        separator: "var(--lq-color-separator)",
        label: "light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))",
        "label-secondary": "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))",
      },
      spacing,
      borderRadius,
      fontFamily: { sans: "var(--lq-font-family-sans)" },
      fontSize,
    },
  },
}
