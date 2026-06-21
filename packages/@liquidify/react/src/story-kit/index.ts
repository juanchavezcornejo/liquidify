/**
 * Dev-only Storybook helpers shared by component `*.stories.tsx` files.
 *
 * Not exported from the package entry point — imported directly by stories
 * (e.g. `import { StorySection } from "../../story-kit"`). Keeps every
 * component's Storybook page uniform per the story-section taxonomy (ADR-0016).
 */

export type { BlockProps, CaptionProps, GridProps, SectionCardProps, StackProps } from "./primitives"
export { Block, Caption, Grid, Row, SectionCard, Stack } from "./primitives"
export type { StorySectionProps, StorySectionTitle } from "./story-section"
export { STORY_SECTION_VOCAB, StorySection } from "./story-section"
