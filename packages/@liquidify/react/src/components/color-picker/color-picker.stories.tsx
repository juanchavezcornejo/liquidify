"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useRef, useState } from "react"
import { Icon } from "../../icon"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { ColorPicker } from "./color-picker"

// A controlled, live example — owns its own hex-string state so `value` +
// `onChange` drive the round-trip from a real selection in the platform's
// colour picker, not a fixed defaultValue snapshot.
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

const NativeFormExample = () => {
  const input = useRef<HTMLInputElement>(null)
  const [submitted, setSubmitted] = useState("No form submitted")
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        setSubmitted(String(new FormData(event.currentTarget).get("stroke")))
      }}
    >
      <Stack>
        <ColorPicker ref={input} label="Form color" name="stroke" defaultValue="#00ff00" supportsOpacity={false} />
        <Row>
          <Button aria-label="Reset color" type="reset">
            Reset color
          </Button>
          <Button aria-label="Focus color" type="button" onClick={() => input.current?.focus()}>
            Focus color
          </Button>
          <Button aria-label="Read form" type="submit">
            Read form
          </Button>
        </Row>
        <Caption>{submitted}</Caption>
      </Stack>
    </form>
  )
}

/** Native input ref, form entry and silent reset; no platform popup automation. */
export const NativeForm: Story = { render: () => <NativeFormExample /> }

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders ColorPicker 1:1 with the engine —
    // layout and prose come only from the sanctioned story-kit primitives
    // (ADR-0020, `no_story_styling`).
    <Stack>
      <StoryBlock title="Labelled row" details="The default labelled well (leading label + trailing well), at rest.">
        <ColorPicker label="Stroke" defaultValue="#ff2d55" />
      </StoryBlock>

      <StoryBlock
        title="States & Content"
        details="idle, disabled, and supportsOpacity true/false (the platform picker offers an opacity axis or not; the activated surface is the OS's own)."
      >
        <Row gap="var(--lq-space-24)">
          <ColorPicker label="Idle" defaultValue="#007aff" />
          <ColorPicker label="Disabled" defaultValue="#8e8e93" disabled />
          <ColorPicker label="With opacity" defaultValue="#34c759" supportsOpacity />
          <ColorPicker label="Opaque only" defaultValue="#ff9500" supportsOpacity={false} />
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
        details="A live, controlled well — value + onChange round-trip through parent state; the caption mirrors the current hex string, updating live as the OS picker is dragged."
      >
        <LiveSwatch />
      </StoryBlock>
    </Stack>
  ),
}
