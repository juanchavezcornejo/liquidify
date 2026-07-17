"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { Row, Stack, StoryBlock } from "../../story-kit"
// TEMPORARY phase-5 staging import: the ColorPicker CSS lives in
// `src/styles/phase5/color-picker.css` until the serial lander merges it into
// the aggregate `styles.css`. The lander removes this line when it deletes the
// staging file. It renders the well + sheet locally for Storybook/e2e.
import "../../styles/phase5/color-picker.css"
import { ColorPicker } from "./color-picker"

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
    </Stack>
  ),
}
