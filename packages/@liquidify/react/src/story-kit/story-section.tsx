import type { CSSProperties, ReactNode } from "react"

/**
 * The sanctioned vocabulary of Storybook section titles.
 *
 * Every component's Storybook page groups its demos into {@link StorySection}s
 * drawn from this set, so the catalog reads uniformly. The per-component subset
 * is chosen from the reference video and confirmed at `/plan-spec`; the
 * `story_sections` checker only guards membership. Extend this list via PR when
 * a genuinely new axis appears.
 */
export const STORY_SECTION_VOCAB = [
  "Styles",
  "Button style",
  "Sizes",
  "Roles",
  "States & Content",
  "Icons",
  "Tint palette",
  "Palette",
  "Segmented",
  "Wheel",
  "Layout",
  "Placement",
  "Density",
  "Content",
] as const

/** A single sanctioned story-section title from {@link STORY_SECTION_VOCAB}. */
export type StorySectionTitle = (typeof STORY_SECTION_VOCAB)[number]

/** Props for {@link StorySection}. */
export interface StorySectionProps {
  /** The section heading; must be a member of {@link STORY_SECTION_VOCAB}. */
  readonly title: StorySectionTitle
  /** The demos rendered beneath the heading. Omit for a placeholder section. */
  readonly children?: ReactNode
}

const LABEL_STYLE: CSSProperties = {
  margin: "0 0 12px",
  fontSize: 12,
  fontWeight: 600,
  // Theme-aware muted heading: flips with <Theme> via the label-secondary pair
  // (LQ-534) instead of a scheme-locked grey literal.
  color: "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
}

const ROW_STYLE: CSSProperties = {
  display: "flex",
  gap: 12,
  flexWrap: "wrap",
  alignItems: "center",
}

/**
 * A titled section wrapper for component Storybook pages.
 *
 * Pages compose one `StorySection` per axis (Styles, Sizes, …) so every
 * component renders the same shape of catalog. Dev-only story chrome — it is
 * not part of the shipped component surface.
 *
 * @example
 * ```tsx
 * <StorySection title="Sizes">
 *   {SIZES.map((s) => <Toggle key={s} size={s} />)}
 * </StorySection>
 * ```
 */
export const StorySection = ({ title, children }: StorySectionProps) => (
  <section style={{ marginBottom: 32 }}>
    <p style={LABEL_STYLE}>{title}</p>
    <div style={ROW_STYLE}>{children}</div>
  </section>
)
