/**
 * Dev-only Storybook helpers shared by component `*.stories.tsx` files.
 *
 * Not exported from the package entry point — imported directly by stories
 * (e.g. `import { StorySection } from "../../story-kit"`). Keeps every
 * component's Storybook page uniform per the story-section taxonomy (ADR-0018).
 */

export type { CaptionProps, StackProps } from "./primitives"
export { Caption, Row, Stack } from "./primitives"
export type { StorySectionProps, StorySectionTitle } from "./story-section"
export { STORY_SECTION_VOCAB, StorySection } from "./story-section"
