import type { Meta, StoryObj } from "@storybook/react"
import { ICON_NAMES, Icon } from "./icon"
import { LIQUID_COLORS } from "./liquid-component-props"
import { Caption, Grid, Row, Stack, StoryBlock } from "./story-kit"

const meta = {
  title: "Presentational/Icon",
  component: Icon,
  args: { name: "volume" },
  argTypes: {
    name: { control: "select", options: ICON_NAMES },
    tint: { control: "select", options: LIQUID_COLORS },
    "aria-label": { control: "text" },
  },
} satisfies Meta<typeof Icon>

export default meta

type Story = StoryObj<typeof meta>

/**
 * The Icon surface on one page — the full glyph set plus the tint axis.
 *
 * - **Gallery** — every registered glyph, filled dynamically from
 *   {@link ICON_NAMES} so a newly-registered glyph appears here with no edit to
 *   this story. Each cell captions the `name` you pass to `<Icon name="…" />`.
 * - **Tints** — the SwiftUI `.tint(_:)` analogue; `currentColor` fill means one
 *   glyph recolours across the whole restricted {@link LIQUID_COLORS} palette.
 */
export const Default: Story = {
  render: () => (
    <Stack>
      <StoryBlock
        title="Every registered glyph"
        details="Self-drawn / permissively-licensed placeholders — no Apple SF Symbol paths. An unregistered name falls back to the rounded-square placeholder."
      >
        <Grid cols={5}>
          {ICON_NAMES.map((name) => (
            <Stack key={name} gap="var(--lq-space-8)" align="center">
              <Icon name={name} />
              <Caption>{name}</Caption>
            </Stack>
          ))}
        </Grid>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="The same glyph resolved through every LiquidColor via data-tint; the default (untinted) glyph uses label-primary."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Icon name="gear" />
            <Caption>default</Caption>
          </Stack>
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Icon name="gear" tint={tint} />
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>
    </Stack>
  ),
}
