"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { LabeledContent } from "../labeled-content/labeled-content"
import { Toggle } from "./toggle"
// TEMPORARY phase-5 staging import (LQ-752): the checkbox variant's CSS lives in
// src/styles/phase5/toggle.css until the serial lander merges it into the
// aggregate styles.css. Remove this import when the lander lands those rules.
import "../../styles/phase5/toggle.css"

const meta = {
  title: "Controls/Toggle",
  component: Toggle,
  args: { "aria-label": "Setting" },
  argTypes: {
    checked: { control: "boolean" },
    defaultChecked: { control: "boolean" },
    disabled: { control: "boolean" },
    size: { control: "select", options: ["small", "regular"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Toggle>

export default meta

type Story = StoryObj<typeof meta>

// A controlled, live example — owns its own `on` state so the flood/slide/
// contract spring is driven by a real gesture, not a fixed defaultChecked
// snapshot (spec ## Anatomy "Interactive flip").
const LiveFlip = () => {
  const [on, setOn] = useState(false)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <Toggle aria-label="Airplane Mode" checked={on} onChange={setOn} />
      <Caption>{on ? "on" : "off"}</Caption>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Toggles 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StoryBlock
        title="States"
        details="Four switch states — on, off, disabled-on, and disabled-off; the thumb translates and the track tints on the active state."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="On" defaultChecked />
            <Caption>on</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Off" />
            <Caption>off</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Disabled on" disabled defaultChecked />
            <Caption>disabled on</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Disabled off" disabled />
            <Caption>disabled off</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Interactive flip"
        details="A live, controlled switch — tap, drag past the midpoint, or press Space/Enter to run the flood/slide/contract spring."
      >
        <LiveFlip />
      </StoryBlock>

      <StoryBlock
        title="Sizes"
        details="The small · regular ToggleSize subset (ADR-0018), each on + off, to verify the compact-vs-default track/thumb geometry."
      >
        <Row gap="var(--lq-space-24)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Small on" size="small" defaultChecked />
            <Caption>small · on</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Small off" size="small" />
            <Caption>small · off</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Regular on" size="regular" defaultChecked />
            <Caption>regular · on</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Regular off" size="regular" />
            <Caption>regular · off</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="All 13 system tints on the checked fill — 4-per-row adaptive grid matching the iOS TintSweep layout."
      >
        <Row gap="var(--lq-space-12)" justify="center">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Toggle aria-label={`${tint} on`} tint={tint} defaultChecked />
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Labelled row"
        details="A switch in a settings-style labelled row — LabeledContent's centered alignment seats the control against its label; the switch's own aria-label mirrors the row so it is reachable by accessible name (automation-use scenario)."
      >
        <Stack gap="var(--lq-space-12)">
          <LabeledContent label="Reduce Motion" align="center">
            <Toggle aria-label="Reduce Motion" defaultChecked />
          </LabeledContent>
          <LabeledContent label="Wi-Fi" align="center">
            <Toggle aria-label="Wi-Fi" />
          </LabeledContent>
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Button style"
        details="Button toggleStyle — checked gets a translucent prominent fill, unchecked is borderless; shown in default (blue) and red tints."
      >
        <Stack gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)">
            <Row gap="var(--lq-space-12)">
              <Toggle aria-label="Bold" variant="button" defaultChecked>
                <Icon name="bold" />
                Bold
              </Toggle>
              <Toggle aria-label="Italic" variant="button">
                <Icon name="italic" />
                Italic
              </Toggle>
              <Toggle aria-label="Underline disabled checked" variant="button" disabled defaultChecked>
                <Icon name="underline" />
                Underline
              </Toggle>
              <Toggle aria-label="Strikethrough disabled" variant="button" disabled>
                <Icon name="strikethrough" />
                Strikethrough
              </Toggle>
            </Row>
            <Caption>default tint</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Row gap="var(--lq-space-12)">
              <Toggle aria-label="Bold red" variant="button" tint="red" defaultChecked>
                <Icon name="bold" />
                Bold
              </Toggle>
              <Toggle aria-label="Italic red" variant="button" tint="red">
                <Icon name="italic" />
                Italic
              </Toggle>
              <Toggle aria-label="Underline red disabled checked" variant="button" tint="red" disabled defaultChecked>
                <Icon name="underline" />
                Underline
              </Toggle>
              <Toggle aria-label="Strikethrough red disabled" variant="button" tint="red" disabled>
                <Icon name="strikethrough" />
                Strikethrough
              </Toggle>
            </Row>
            <Caption>tint: red</Caption>
          </Stack>
        </Stack>
      </StoryBlock>
    </Stack>
  ),
}

// A controlled mixed (indeterminate) checkbox — starts tri-state and, on
// activation, commits a concrete `true` and clears the overlay (the APG default,
// O3): the consumer owns `indeterminate`, so the story wires it down alongside
// `checked`. Deriving mixed from child selection is caller logic; here it is a
// simple parent-of-group demo.
const MixedCheckbox = () => {
  const [checked, setChecked] = useState(false)
  const [indeterminate, setIndeterminate] = useState(true)
  return (
    <Toggle
      variant="checkbox"
      checked={checked}
      indeterminate={indeterminate}
      onChange={(next) => {
        setChecked(next)
        setIndeterminate(false)
      }}
    >
      Mixed
    </Toggle>
  )
}

// The `.toggleStyle(.checkbox)` analogue (macOS-family `CheckboxToggleStyle`) —
// a leading rounded-square glass box with a trailing label, no thumb / no
// liquid-lens. Drives the checkbox e2e + a11y + screenshot matrix
// (toggle.checkbox.e2e.spec.ts). Each sample's accessible name comes from its
// visible text label; the checked/mixed box tint auto-defaults to accent (O1).
export const Checkbox: Story = {
  render: () => (
    <Stack>
      <StoryBlock
        title="States & Content"
        details="Checkbox toggleStyle — off (empty bordered box), on (accent fill + checkmark), mixed (accent fill + dash, from the tri-state allowsMixedState lineage), disabled, and the small·regular size axis. On/off is the glyph, not colour alone (ADR-0019)."
      >
        <Row gap="var(--lq-space-16)" align="center">
          <Toggle variant="checkbox">Off</Toggle>
          <Toggle variant="checkbox" defaultChecked>
            On
          </Toggle>
          <MixedCheckbox />
          <Toggle variant="checkbox" disabled>
            Disabled off
          </Toggle>
          <Toggle variant="checkbox" size="small" defaultChecked>
            Small on
          </Toggle>
          <Toggle variant="checkbox" size="small">
            Small off
          </Toggle>
        </Row>
      </StoryBlock>
    </Stack>
  ),
}
