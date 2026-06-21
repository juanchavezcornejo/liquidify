import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Stack, StorySection } from "../../story-kit"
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
    // No wrapper styling: the page renders ProgressIndicators 1:1 with the engine
    // and mirrors the Slider examples page — bare StorySections in a Stack, the
    // linear bars at the same fixed Slider-track width (ADR-0020).
    <Stack>
      <StorySection title="Styles">
        {/* Indeterminate circular spinner — bare, then with a label. The labelled
            form renders "Loading" BELOW the spinner (the component's own <Text>,
            default font size), matching SwiftUI ProgressView("Loading") and the
            iOS sim Indeterminate section. */}
        <ProgressIndicator aria-label="Spinner" />
        <ProgressIndicator aria-label="Loading">Loading</ProgressIndicator>
      </StorySection>

      <StorySection title="States & Content">
        {/* Determinate linear bars — 0 / 25 / 50 / 75 / 100%. Each bar reuses the
            shared Slider track (rail + fill, no thumb) at the same fixed width;
            the percentage is the component's own label (<Text>, default font size)
            sitting ABOVE the bar. Listed directly in the StorySection like the
            Slider page lists its sliders. */}
        <ProgressIndicator aria-label="0%" value={0}>
          0%
        </ProgressIndicator>
        <ProgressIndicator aria-label="25%" value={0.25}>
          25%
        </ProgressIndicator>
        <ProgressIndicator aria-label="50%" value={0.5}>
          50%
        </ProgressIndicator>
        <ProgressIndicator aria-label="75%" value={0.75}>
          75%
        </ProgressIndicator>
        <ProgressIndicator aria-label="100%" value={1}>
          100%
        </ProgressIndicator>
      </StorySection>

      <StorySection title="Sizes">
        {/* Circular spinner size sweep — small / regular / large. The size axis
            applies to the circular variant only (the linear bar is fixed). */}
        <Stack gap="var(--lq-space-12)">
          <Caption>small</Caption>
          <ProgressIndicator aria-label="Small spinner" size="small" />
          <Caption>regular</Caption>
          <ProgressIndicator aria-label="Regular spinner" size="regular" />
          <Caption>large</Caption>
          <ProgressIndicator aria-label="Large spinner" size="large" />
        </Stack>
      </StorySection>

      <StorySection title="Tint palette">
        {/* 13-tint sweep at 60% — same 2-column 1fr grid the Slider tint palette
            uses, so each linear bar reads at the shared track width. */}
        <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
          {LIQUID_COLORS.map((tint) => (
            <ProgressIndicator key={tint} aria-label={`${tint} 60%`} value={0.6} tint={tint} />
          ))}
        </Grid>
      </StorySection>
    </Stack>
  ),
}
