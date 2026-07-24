"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { ColorPicker } from "./color-picker"

// A controlled, live example — owns its own hex-string state so `value` +
// `onChange` drive the well/sheet round-trip from a real selection, not a
// fixed defaultValue snapshot.
const LiveSwatch = () => {
  const [color, setColor] = useState("#007aff")
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <ColorPicker aria-label="Live swatch" label="Live" value={color} onChange={setColor} />
      <Caption>{color}</Caption>
    </Stack>
  )
}

const meta = {
  title: "Controls/ColorPicker",
  component: ColorPicker,
  args: { label: "Stroke" },
} satisfies Meta<typeof ColorPicker>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders ColorPicker 1:1 with the engine —
    // layout and prose come only from the sanctioned story-kit primitives
    // (ADR-0020, `no_story_styling`).
    <Stack>
      <StoryBlock title="Labelled row" details="The default labelled well (leading label + trailing well), closed.">
        <ColorPicker label="Stroke" defaultValue="#ff2d55" />
      </StoryBlock>

      <StoryBlock
        title="States & Content"
        details="closed and open (sheet) side by side, disabled, and supportsOpacity true/false (opacity row present vs absent)."
      >
        <Row gap="var(--lq-space-24)">
          <ColorPicker label="Closed" defaultValue="#007aff" />
          <ColorPicker label="Open" defaultValue="#34c759" defaultOpen />
          <ColorPicker label="Disabled" defaultValue="#8e8e93" disabled />
          <ColorPicker label="Opaque only" defaultValue="#ff9500" supportsOpacity={false} defaultOpen />
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Content"
        details="The custom-label well (leading glyph + text) and the labelsHidden well-only form."
      >
        <Row gap="var(--lq-space-24)">
          <ColorPicker
            label={
              <>
                <Icon name="bold" />
                Fill
              </>
            }
            defaultValue="#5856d6"
          />
          <ColorPicker label="Highlight" defaultValue="#ffd60a" labelsHidden />
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled well — value + onChange round-trip through parent state; the caption mirrors the committed hex string."
      >
        <LiveSwatch />
      </StoryBlock>
    </Stack>
  ),
}
