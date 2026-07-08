import type { Meta, StoryObj } from "@storybook/react"
import { Block, Stack, StoryBlock } from "../../story-kit"
import { LabeledContent } from "../labeled-content/labeled-content"
import { Text } from "../text/text"
import { Divider } from "./divider"

/**
 * Divider gallery — the catalog page across its two orientations and its
 * material-less posture on a glass container. No in-story `<Theme>` wrapper —
 * the dark scheme is the Storybook global toggle (ADR-0020) — and no story
 * styling beyond the sanctioned `story-kit` primitives.
 */
const meta = {
  title: "Presentational/Divider",
  component: Divider,
  argTypes: {
    orientation: { control: "select", options: ["horizontal", "vertical"] },
  },
} satisfies Meta<typeof Divider>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Dividers 1:1 — Divider itself
    // never carries glass; layout and prose come only from the story-kit
    // primitives.
    <Stack>
      <StoryBlock
        title="Layout"
        details="The demo's Horizontal section (rules between Above/Between/Below text in a column) and Vertical section (rules between Left/Middle/Right text in a 44pt-tall row) — the two orientation values side by side."
      >
        <Block>
          <Stack gap="var(--lq-space-32)">
            <Stack gap="var(--lq-space-8)">
              <Text variant="body">Above</Text>
              <Divider />
              <Text variant="body">Between</Text>
              <Divider />
              <Text variant="body">Below</Text>
            </Stack>
            <Block
              vars={{
                height: "var(--lq-hit-target-touch)",
                display: "flex",
                alignItems: "center",
                gap: "var(--lq-space-12)",
              }}
            >
              <Text variant="body">Left</Text>
              <Divider orientation="vertical" />
              <Text variant="body">Middle</Text>
              <Divider orientation="vertical" />
              <Text variant="body">Right</Text>
            </Block>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Translucent"
        details="The demo's On glass section: a Divider between two LabeledContent rows, each carrying variant=translucent — the one composition where Divider renders on top of a glass surface it does not itself own."
      >
        <Block>
          <Stack gap="var(--lq-space-8)">
            <LabeledContent label="Version" value="2.6.0" variant="translucent" />
            <Divider />
            <LabeledContent label="Wi-Fi" value="Liquid-5G" variant="translucent" />
          </Stack>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
