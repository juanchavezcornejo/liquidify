"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Stack, StoryBlock } from "../../story-kit"
import { Slider } from "./slider"

const meta = {
  title: "Controls/Slider",
  component: Slider,
  args: { "aria-label": "Volume" },
  argTypes: {
    value: { control: "number" },
    defaultValue: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
    variant: { control: "select", options: ["plain", "stepped", "bounds"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Slider>

export default meta

type Story = StoryObj<typeof meta>

// A controlled, live example — owns its own value state so `value` +
// `onChange` drive the thumb from a real drag/keyboard gesture, not a fixed
// defaultValue snapshot.
const LiveSlider = () => {
  const [value, setValue] = useState(0.5)
  return (
    <Stack gap="var(--lq-space-8)">
      <Slider aria-label="Controlled volume" value={value} onChange={setValue} />
      <Caption>{Math.round(value * 100)}%</Caption>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Sliders 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StoryBlock
        title="States & Content"
        details="Four positions across the track — rest, mid, max, and disabled; disabled fades the fill and thumb."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Rest" defaultValue={0.4} />
              <Caption>rest</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Mid" defaultValue={0.55} />
              <Caption>mid</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Max" defaultValue={1} />
              <Caption>max</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Disabled" disabled defaultValue={0.6} />
              <Caption>disabled</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Styles"
        details="Three track variants — plain (continuous), stepped (snaps to step), and bounds (volume glyphs flank a shortened track)."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Plain" variant="plain" defaultValue={0.5} />
              <Caption>plain — continuous full-width track</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Stepped" variant="stepped" step={0.1} defaultValue={0.5} />
              <Caption>stepped — snaps to step (0.1 across 0–1)</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider
                aria-label="Bounds"
                variant="bounds"
                defaultValue={0.5}
                minLabel={<Icon name="volume" />}
                maxLabel={<Icon name="volume-high" />}
              />
              <Caption>bounds — volume glyphs flank a shortened track</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="All 13 system tints at 60% fill — track fill and thumb glow both track the active tint token."
      >
        <Block>
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <Stack key={tint} gap="var(--lq-space-8)">
                <Slider aria-label={`${tint} fill`} tint={tint} defaultValue={0.6} />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled track — value + onChange round-trip through parent state; the caption mirrors the committed percentage."
      >
        <Block>
          <LiveSlider />
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
