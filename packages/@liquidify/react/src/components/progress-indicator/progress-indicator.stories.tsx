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
              affordance. Mirrors the iOS sim indeterminate cell. */}
          <Row gap="var(--lq-space-24)">
            <Stack gap="var(--lq-space-8)">
              <ProgressIndicator aria-label="Loading" />
              <Caption>Indeterminate</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <ProgressIndicator aria-label="Loading" label="Loading" />
              <Caption>With label</Caption>
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="States & Content">
          {/* Determinate linear bar — value at 0 / 25 / 50 / 75 / 100%.
              Mirrors the iOS sim determinate cell. */}
          <Stack gap="var(--lq-space-12)">
            <Row gap="var(--lq-space-12)">
              <ProgressIndicator aria-label="0%" value={0} />
              <Caption>0%</Caption>
            </Row>
            <Row gap="var(--lq-space-12)">
              <ProgressIndicator aria-label="25%" value={0.25} />
              <Caption>25%</Caption>
            </Row>
            <Row gap="var(--lq-space-12)">
              <ProgressIndicator aria-label="50%" value={0.5} label="50%" />
              <Caption>50% with label</Caption>
            </Row>
            <Row gap="var(--lq-space-12)">
              <ProgressIndicator aria-label="75%" value={0.75} />
              <Caption>75%</Caption>
            </Row>
            <Row gap="var(--lq-space-12)">
              <ProgressIndicator aria-label="100%" value={1} />
              <Caption>100%</Caption>
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Sizes">
          {/* Circular spinner size sweep — small / regular / large.
              The linear bar has a fixed geometry; only the spinner is sizable. */}
          <Row gap="var(--lq-space-24)">
            <Stack gap="var(--lq-space-8)">
              <ProgressIndicator aria-label="Small spinner" size="small" />
              <Caption>Small</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <ProgressIndicator aria-label="Regular spinner" size="regular" />
              <Caption>Regular</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <ProgressIndicator aria-label="Large spinner" size="large" />
              <Caption>Large</Caption>
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* 13-tint sweep at 60% — confirms the LiquidColor axis works across
              the full system-colour vocabulary. Mirrors the iOS TintSweep. */}
          <Grid cols={4} gap="var(--lq-space-12)">
            {LIQUID_COLORS.map((tint) => (
              <Stack key={tint} gap="var(--lq-space-4)">
                <ProgressIndicator aria-label={`${tint} 60%`} value={0.6} tint={tint} />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
