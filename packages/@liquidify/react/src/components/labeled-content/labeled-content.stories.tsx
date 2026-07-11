import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { Block, Stack, StoryBlock } from "../../story-kit"
import { Label } from "../label/label"
import { LabeledContent } from "./labeled-content"

/**
 * LabeledContent gallery — the catalog page across its content shapes. No
 * in-story `<Theme>` wrapper — the dark scheme is the Storybook global toggle
 * (ADR-0020) — and no story styling beyond the sanctioned `story-kit`
 * primitives.
 */
const meta = {
  title: "Presentational/LabeledContent",
  component: LabeledContent,
  args: { label: "Version", value: "2.6.0" },
  argTypes: {
    label: { control: "text" },
    value: { control: "text" },
  },
} satisfies Meta<typeof LabeledContent>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders LabeledContent rows 1:1 — a static,
    // glass-free detail row.
    <Stack>
      <StoryBlock
        title="Content"
        details="The four value rows verbatim from the demo: label+value string pairs (Version/2.6.0, Wi-Fi/Liquid-5G) and label+children content pairs (Storage/128 GB, Downloaded/formatted date 7 Jul)."
      >
        <Block>
          <Stack gap="var(--lq-space-16)">
            <LabeledContent label="Version" value="2.6.0" />
            <LabeledContent label="Wi-Fi" value="Liquid-5G" />
            <LabeledContent label="Storage">128 GB</LabeledContent>
            <LabeledContent label="Downloaded">7 Jul</LabeledContent>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Icons"
        details="The With icon label row: a <Label> (dot.radiowaves.right glyph + Bluetooth) composed as the LabeledContent label, value On. Label's default body/primary matches LabeledContent's own label typography, so no titleProps override is needed."
      >
        <Block>
          <LabeledContent label={<Label title="Bluetooth" icon={<Icon name="dot.radiowaves.right" />} />} value="On" />
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
