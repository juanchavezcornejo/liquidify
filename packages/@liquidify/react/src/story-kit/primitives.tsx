import type { CSSProperties, ReactNode } from "react"
import type { LiquidColor } from "../liquid-component-props"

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
  /**
   * `align-items` value for vertical stacks. Defaults to `"stretch"`.
   * Pass `"center"` to horizontally centre each child (e.g. button + caption
   * label columns in a horizontal demo row).
   */
  readonly align?: string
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

const columnStyle = (gap: string, align?: string): CSSProperties => ({
  display: "flex",
  flexDirection: "column",
  gap,
  ...(align ? { alignItems: align } : {}),
})

const rowStyle = (gap: string, justify = "flex-start"): CSSProperties => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: justify,
  gap,
})

/** Vertical stack with a token-spaced gap (default `--lq-space-24`). */
export const Stack = ({ children, gap = "var(--lq-space-24)", align }: StackProps) => (
  <div style={columnStyle(gap, align)}>{children}</div>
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

/** The gradient hue a {@link Panel} fills with — any restricted system colour. */
export type PanelTint = LiquidColor

// A fixed vivid gradient (135° light→dark of the chosen system hue). Every
// {@link LiquidColor} has a `--lq-color-system-<hue>-default-{light,dark}` pair,
// so the gradient is derived by name. Deliberately NOT theme-flipping — a demo
// panel is a solid content surface, not chrome that tracks the scheme; the
// on-accent label token reads on all thirteen hues.
const panelGradient = (tint: PanelTint): string =>
  `linear-gradient(135deg, var(--lq-color-system-${tint}-default-light), var(--lq-color-system-${tint}-default-dark))`

const PANEL_STYLE: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "calc(var(--lq-space-64) * 2)",
  height: "calc(var(--lq-space-64) + var(--lq-space-24))",
  borderRadius: "var(--lq-radius-14)",
  // The on-accent label token (white-ish) — reads on all four vivid gradients.
  color: "var(--lq-color-on-action-primary)",
}

/** Props for {@link Panel}. */
export interface PanelProps {
  readonly children: ReactNode
  /** Which vivid gradient hue fills the rectangle. */
  readonly tint: PanelTint
}

/**
 * A gradient-filled rectangle a story uses as a content source — e.g. the
 * anchor a {@link "../components/context-menu"} presents its menu from — so the
 * demo reads as a panel rather than a button. Centres its child both axes
 * (typically a `<Text color="inherit">`, which picks up the white panel
 * colour). Dev-only story chrome.
 */
export const Panel = ({ children, tint }: PanelProps) => (
  <div style={{ ...PANEL_STYLE, background: panelGradient(tint) }}>{children}</div>
)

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

/** Props for {@link StoryBlock}. */
export interface StoryBlockProps {
  readonly children: ReactNode
  /** Short heading — identifies the axis or feature being demonstrated. */
  readonly title: string
  /** One-sentence description of what the section shows or how it works. */
  readonly details: string
}

const BLOCK_TITLE_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--lq-font-size-title2)",
  fontWeight: "var(--lq-font-weight-semibold)",
  color: "light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))",
}

const BLOCK_DETAILS_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--lq-font-size-body)",
  lineHeight: "var(--lq-line-height-body)",
  color: "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))",
  width: "100%",
}

/**
 * Full-width inspector block for dev-tooling Storybook pages (Engine / Motion / Tokens).
 *
 * Renders a title, a one-sentence description, and the demo content beneath —
 * always stretching to the story container width. Standard wrapper for all
 * component catalog and inspector Storybook pages.
 *
 * Dev-only story chrome; not part of the shipped component surface.
 */
export const StoryBlock = ({ title, details, children }: StoryBlockProps) => (
  <div
    style={{
      width: "100%",
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      gap: "var(--lq-space-12)",
      border: "1.5px solid var(--lq-color-separator)",
      borderRadius: "var(--lq-radius-14)",
      padding: "var(--lq-space-16)",
    }}
  >
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--lq-space-4)" }}>
      <p style={BLOCK_TITLE_STYLE}>{title}</p>
      <p style={BLOCK_DETAILS_STYLE}>{details}</p>
    </div>
    <div
      style={{
        borderTop: "1.5px solid var(--lq-color-separator)",
        paddingTop: "var(--lq-space-12)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {children}
    </div>
  </div>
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
