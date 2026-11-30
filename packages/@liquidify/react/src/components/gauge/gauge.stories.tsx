import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Stack, StoryBlock } from "../../story-kit"
import { Gauge } from "./gauge"

/**
 * Gauge gallery — the catalog page across its four `variant` rows and the
 * 13-tint ring sweep. No in-story `<Theme>` wrapper — the dark scheme is the
 * Storybook global toggle (ADR-0020) — and no story styling beyond the
 * sanctioned `story-kit` primitives.
 */
const meta = {
  title: "Presentational/Gauge",
  component: Gauge,
  args: { "aria-valuetext": "0.68", value: 0.68, label: "Speed" },
  argTypes: {
    value: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    variant: {
      control: "select",
      options: ["linearCapacity", "accessoryCircularCapacity", "accessoryLinear", "accessoryCircular"],
    },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Gauge>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Gauges 1:1, no glass surface of
    // their own — layout and prose come only from the story-kit primitives.
    <Stack>
      <StoryBlock
        title="Styles"
        details="The four variant rows verbatim from the demo: linearCapacity (Speed), accessoryCircularCapacity (CPU), accessoryLinear (Load + 68%), accessoryCircular (BPM, bounded 0…220, value 120)."
      >
        <Block>
          <Stack gap="var(--lq-space-24)">
            <Stack gap="var(--lq-space-8)">
              <Gauge aria-valuetext={String(0.68)} value={0.68} label="Speed" />
              <Caption>linearCapacity</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Gauge aria-valuetext={String(0.68)} variant="accessoryCircularCapacity" value={0.68} label="CPU" />
              <Caption>accessoryCircularCapacity</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Gauge
                aria-valuetext={"68%"}
                variant="accessoryLinear"
                value={0.68}
                label="Load"
                currentValueLabel="68%"
              />
              <Caption>accessoryLinear</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Gauge
                aria-valuetext={String(120)}
                variant="accessoryCircular"
                min={0}
                max={220}
                value={120}
                label="BPM"
                currentValueLabel={120}
                minimumValueLabel={0}
                maximumValueLabel={220}
              />
              <Caption>accessoryCircular (bounded 0…220)</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="13 accessoryCircularCapacity rings, one per LiquidColor. The visual label is empty, so each ring carries an explicit aria-label (Gauge never synthesizes a name from tint)."
      >
        <Block>
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <Stack key={tint} gap="var(--lq-space-8)">
                <Gauge
                  aria-valuetext={String(0.6)}
                  variant="accessoryCircularCapacity"
                  value={0.6}
                  label=""
                  aria-label={tint}
                  tint={tint}
                />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
