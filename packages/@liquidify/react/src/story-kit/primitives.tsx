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
  /**
   * `justify-content` value for horizontal rows — a CSS value or a
   * `var(--lq-*)` token reference (e.g. `var(--lq-toggle-row-justify)`).
   * Defaults to `"flex-start"` (left-aligned, the original behaviour).
   * Pass `"space-between"` for settings-style rows where the label sits on
   * the leading edge and the control on the trailing edge.
   */
  readonly justify?: string
}

/** Props for {@link SectionCard}. */
export interface SectionCardProps {
  readonly children: ReactNode
  /**
   * Visual variant.
   * - `"filled"` (default) — translucent frosted background for component
   *   catalog rows (Toggle, Button, Slider …).
   * - `"outline"` — transparent background with a 1pt separator stroke;
   *   matches the iOS Picker palette / inline section appearance where the
   *   diagonal-stripe canvas shows through the card.
   */
  readonly variant?: "filled" | "outline"
}

/** Props for {@link Grid}. */
export interface GridProps {
  readonly children: ReactNode
  /** Number of columns (default 4). */
  readonly cols?: number
  /** Gap between cells — a `--lq-space-*` token reference. */
  readonly gap?: string
  /**
   * Column sizing strategy (default `"auto"`).
   * - `"auto"` — each column is sized to its content (compact cells like toggles).
   * - `"1fr"` — columns share available width equally (full-width cells like text fields).
   */
  readonly colSize?: "auto" | "1fr"
}

const columnStyle = (gap: string): CSSProperties => ({
  display: "flex",
  flexDirection: "column",
  gap,
})

const rowStyle = (gap: string, justify = "flex-start"): CSSProperties => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: justify,
  gap,
})

/** Vertical stack with a token-spaced gap (default `--lq-space-24`). */
export const Stack = ({ children, gap = "var(--lq-space-24)" }: StackProps) => (
  <div style={columnStyle(gap)}>{children}</div>
)

/** Horizontal row — wraps, centre-aligned, token-spaced gap (default `--lq-space-12`). */
export const Row = ({ children, gap = "var(--lq-space-12)", justify }: StackProps) => (
  <div style={rowStyle(gap, justify)}>{children}</div>
)

/** Props for {@link Block}. */
export interface BlockProps {
  readonly children: ReactNode
  /** Explicit width as a `var(--lq-*)` token expression. Defaults to fill (100%). */
  readonly width?: string
  /** Uniform padding as a `var(--lq-*)` token expression (e.g. to inset a bloom example). */
  readonly pad?: string
  /**
   * Extra `--lq-*` custom properties to set on the container — for a story
   * example that overrides a component sizing token (e.g. `--lq-picker-wheel-h`).
   * Values are token expressions; this is the sanctioned home for such writes
   * (ADR-0020) so the story file itself stays style-free.
   */
  readonly vars?: Readonly<Record<string, string>>
}

// Full-width block-flow container. Unlike Stack / Row (flex, which force every
// child to one shared cross-size), this is plain block flow, so each child sizes
// by its OWN `display`: a block-level child fills the width; an inline-level
// child hugs its content.

/**
 * A block-flow container for story pages.
 *
 * Lets a child reveal its intrinsic fill-vs-hug behaviour (e.g. a control whose
 * `display` toggles `block` ↔ `inline-block`) that a flex parent (Stack / Row)
 * would otherwise collapse to a single width. Optional `width` / `pad` / `vars`
 * carry the token-only layout a story example needs without an inline `style` in
 * the story file. Dev-only story chrome.
 */
export const Block = ({ children, width, pad, vars }: BlockProps) => {
  const style = {
    width: width ?? "100%",
    ...(pad !== undefined ? { padding: pad } : {}),
    ...vars,
  } as CSSProperties
  return <div style={style}>{children}</div>
}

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

// Rounded-rect glass card matching the iOS demo scaffold section grouping.
// Subtle bordered card — visible boundary without heavy frosted fill, matching
// the demo-app DemoSection: a thin hairline border only, no translucent
// background fill and no blur so the canvas backdrop is never occluded.
const SECTION_CARD_FILLED_STYLE: CSSProperties = {
  borderRadius: 12,
  border: "0.5px solid light-dark(rgba(0,0,0,0.18), rgba(255,255,255,0.20))",
  overflow: "hidden",
  padding: "0 16px",
}

// Outline variant: transparent background + 1pt separator stroke.
// Matches the Picker palette / inline section appearance where the
// diagonal-stripe canvas shows through (the iOS grouped list section is
// transparent with only a tertiary border when used as a container for
// non-list content like palette items or inline pickers).
const SECTION_CARD_OUTLINE_STYLE: CSSProperties = {
  borderRadius: 12,
  border: "1px solid light-dark(rgba(0,0,0,0.18), rgba(255,255,255,0.20))",
  background: "transparent",
  overflow: "hidden",
  padding: "0 16px",
}

/**
 * A rounded-rect glass card matching the iOS demo scaffold section grouping.
 *
 * Mirrors the `List`-style grouped card the iOS demo app wraps each section in
 * (Switch — states, Button style, Tint palette). Dev-only story chrome.
 *
 * Pass `variant="outline"` for picker-palette / inline rows where the
 * canvas background should show through the card boundary.
 */
export const SectionCard = ({ children, variant = "filled" }: SectionCardProps) => (
  <div style={variant === "outline" ? SECTION_CARD_OUTLINE_STYLE : SECTION_CARD_FILLED_STYLE}>{children}</div>
)

const gridStyle = (cols: number, gap: string, colSize: "auto" | "1fr"): CSSProperties => ({
  display: "grid",
  gridTemplateColumns: `repeat(${cols}, ${colSize})`,
  justifyContent: colSize === "1fr" ? "stretch" : "start",
  gap,
})

/**
 * An auto-column CSS grid for story pages. Used to constrain the Tint palette
 * section to the 4-column layout matching the iOS reference.
 *
 * Use `colSize="1fr"` for full-width cells (e.g. text-field tint palette)
 * and the default `colSize="auto"` for compact cells (e.g. toggle buttons).
 */
export const Grid = ({ children, cols = 4, gap = "var(--lq-space-12)", colSize = "auto" }: GridProps) => (
  <div style={gridStyle(cols, gap, colSize)}>{children}</div>
)
