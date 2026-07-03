/**
 * Dev-only Storybook helpers shared by component `*.stories.tsx` files.
 *
 * Not exported from the package entry point — imported directly by stories
 * (e.g. `import { StoryBlock } from "../../story-kit"`). Keeps every
 * component's Storybook page uniform (ADR-0016, ADR-0020).
 */

export type {
  BlockProps,
  CaptionProps,
  GridProps,
  PanelProps,
  PanelTint,
  StackProps,
  StoryBlockProps,
} from "./primitives"
export { Block, Caption, Grid, Panel, Row, Stack, StoryBlock } from "./primitives"
