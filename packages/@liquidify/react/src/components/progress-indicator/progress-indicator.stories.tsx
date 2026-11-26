"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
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

// A controlled, live example — ProgressIndicator has no internal state at all
// (`value` is a one-way display input, spec `## Interaction`), so every use is
// "controlled" by the parent; this drives that external `value` from a real
// button click rather than a fixed snapshot.
const LiveProgress = () => {
  const [value, setValue] = useState(0)
  const next = (): void => setValue((v) => (v >= 1 ? 0 : Math.min(1, v + 0.25)))
  return (
    <Stack gap="var(--lq-space-12)">
      <ProgressIndicator aria-label="Controlled progress" value={value}>
        {Math.round(value * 100)}%
      </ProgressIndicator>
      <Row gap="var(--lq-space-8)" align="center">
        <Button aria-label="Advance" variant="bordered" onClick={next}>
          Advance
        </Button>
        <Caption>{Math.round(value * 100)}%</Caption>
      </Row>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders ProgressIndicators 1:1 with the engine
    // and mirrors the Slider examples page — bare StoryBlocks in a Stack, the
    // linear bars at the same fixed Slider-track width (ADR-0020).
    <Stack>
      <StoryBlock
        title="Styles"
        details="Circular indeterminate spinner — bare and with a label rendered below the spinner, matching SwiftUI ProgressView behaviour."
      >
        <Row gap="var(--lq-space-24)">
          <Stack gap="var(--lq-space-8)" align="center">
            <ProgressIndicator aria-label="Spinner" />
            <Caption>bare</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ProgressIndicator aria-label="Loading">Loading</ProgressIndicator>
            <Caption>labelled</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="States & Content"
        details="Determinate linear bar at five percentage milestones — 0, 25, 50, 75, and 100 percent with the value as a text label."
      >
        {/* The component renders children as the label above the bar, so no
            separate Caption is added — the value already identifies each item. */}
        <Block>
          <Stack gap="var(--lq-space-12)">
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
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Sizes"
        details="Circular size sweep — small, regular, and large; applies to the circular variant only, the linear bar is fixed height."
      >
        <Row gap="var(--lq-space-24)">
          <Stack gap="var(--lq-space-8)" align="center">
            <ProgressIndicator aria-label="Small spinner" size="small" />
            <Caption>small</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ProgressIndicator aria-label="Regular spinner" size="regular" />
            <Caption>regular</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ProgressIndicator aria-label="Large spinner" size="large" />
            <Caption>large</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="All 13 system tints at 60% progress on the linear bar — fill colour tracks the active tint token."
      >
        <Block>
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <Stack key={tint} gap="var(--lq-space-8)">
                <ProgressIndicator aria-label={`${tint} 60%`} value={0.6} tint={tint} />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, parent-driven bar — `value` is a one-way display input (no internal state), so a button advances it through parent state."
      >
        <Block>
          <LiveProgress />
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
