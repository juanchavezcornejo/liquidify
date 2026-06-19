import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { ProgressIndicator } from "./progress-indicator"

const meta = {
  title: "Controls/ProgressIndicator",
  component: ProgressIndicator,
  args: { "aria-label": "Loading" },
  argTypes: {
    variant: { control: "select", options: ["circular", "linear"] },
    value: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    size: { control: "select", options: ["small", "regular", "large"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof ProgressIndicator>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="Styles">
          {/* Indeterminate circular spinner — the primary "something is happening"
              affordance. Mirrors the iOS sim indeterminate cell: first a bare
              spinner (no label), then a spinner + "Loading" label inline beside
              it. The sim section 1 shows two spinner instances — one bare and
              one with a label. */}
          <Stack gap="var(--lq-space-8)">
            <ProgressIndicator aria-label="Spinner" />
            <ProgressIndicator aria-label="Loading" label="Loading" />
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="States & Content">
          {/* Determinate linear bar — value at 0 / 25 / 50 / 75 / 100%.
              Mirrors the iOS sim determinate cell: Caption label appears ABOVE
              the bar so each row reads label-then-bar (matching the iOS layout
              in refs/sim/progress-indicator/light/overview--top.png). */}
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-4)">
              <Caption>0%</Caption>
              <ProgressIndicator aria-label="0%" value={0} />
            </Stack>
            <Stack gap="var(--lq-space-4)">
              <Caption>25%</Caption>
              <ProgressIndicator aria-label="25%" value={0.25} />
            </Stack>
            <Stack gap="var(--lq-space-4)">
              <Caption>50%</Caption>
              <ProgressIndicator aria-label="50%" value={0.5} label="50%" />
            </Stack>
            <Stack gap="var(--lq-space-4)">
              <Caption>75%</Caption>
              <ProgressIndicator aria-label="75%" value={0.75} />
            </Stack>
            <Stack gap="var(--lq-space-4)">
              <Caption>100%</Caption>
              <ProgressIndicator aria-label="100%" value={1} />
            </Stack>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Sizes">
          {/* Circular spinner size sweep — small / regular / large.
              Rendered in a vertical Stack with a label to the LEFT of each
              spinner, matching the iOS sim sizes-circular layout:
              refs/sim/progress-indicator/light/sizes-circular--small-regular-large.png
              shows a vertical list with size labels left-aligned beside each
              spinner (not a horizontal row of stacked items). */}
          <Stack gap="var(--lq-space-12)">
            <Row gap="var(--lq-space-12)">
              <Caption>Small</Caption>
              <ProgressIndicator aria-label="Small spinner" size="small" />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>Regular</Caption>
              <ProgressIndicator aria-label="Regular spinner" size="regular" />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>Large</Caption>
              <ProgressIndicator aria-label="Large spinner" size="large" />
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* 13-tint sweep at 60% — confirms the LiquidColor axis works across
              the full system-colour vocabulary. Mirrors the iOS TintSweep
              (minWidth:140 per bar). 2-column grid so each linear bar is
              full-width within its cell — matches the demo TintSweep layout. */}
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <ProgressIndicator key={tint} aria-label={`${tint} 60%`} value={0.6} tint={tint} />
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
