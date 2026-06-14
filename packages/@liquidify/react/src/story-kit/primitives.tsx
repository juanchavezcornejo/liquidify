import type { CSSProperties, ReactNode } from "react"

/**
 * Themed layout + caption primitives for Storybook pages (LQ-534, ADR-0020).
 *
 * Stories carry **no inline `style` or `className`** of their own (decision 2);
 * all spacing and prose come from these sanctioned primitives so every page
 * reads uniformly and stays theme-correct. Values are `--lq-*` tokens and the
 * caption colour is a `light-dark()` pair, so text flips with the active
 * `<Theme>` exactly like the engine — no scheme-locked literals.
 *
 * Dev-only story chrome; not part of the shipped component surface.
 */

/** Props shared by the flex layout primitives. */
export interface StackProps {
  readonly children: ReactNode
  /** Gap between children — a `--lq-space-*` token reference. */
  readonly gap?: string
}

const columnStyle = (gap: string): CSSProperties => ({
  display: "flex",
  flexDirection: "column",
  gap,
})

const rowStyle = (gap: string): CSSProperties => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap,
})

/** Vertical stack with a token-spaced gap (default `--lq-space-24`). */
export const Stack = ({ children, gap = "var(--lq-space-24)" }: StackProps) => (
  <div style={columnStyle(gap)}>{children}</div>
)

/** Horizontal row — wraps, centre-aligned, token-spaced gap (default `--lq-space-12`). */
export const Row = ({ children, gap = "var(--lq-space-12)" }: StackProps) => <div style={rowStyle(gap)}>{children}</div>

/** Props for {@link Caption}. */
export interface CaptionProps {
  readonly children: ReactNode
}

// Muted secondary label that flips black↔white-ish with <Theme> via the
// label-secondary token pair — never a scheme-locked literal. `ch` keeps the
// prose to a readable measure without a px literal.
const CAPTION_STYLE: CSSProperties = {
  margin: 0,
  maxWidth: "44ch",
  fontSize: "var(--lq-font-size-footnote)",
  lineHeight: "var(--lq-line-height-footnote)",
  color: "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))",
}

/** A themed, theme-flipping caption/description line for a story page. */
export const Caption = ({ children }: CaptionProps) => <p style={CAPTION_STYLE}>{children}</p>
