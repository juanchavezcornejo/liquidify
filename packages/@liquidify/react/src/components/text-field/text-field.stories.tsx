"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Stack, StoryBlock } from "../../story-kit"
import { TextField } from "./text-field"

const meta = {
  title: "Controls/TextField",
  component: TextField,
  args: { "aria-label": "Field" },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    secure: { control: "boolean" },
    multiline: { control: "boolean" },
    variant: { control: "select", options: ["automatic", "plain", "rounded", "prominent"] },
    distribution: { control: "select", options: ["fill", "fit"] },
    sizing: { control: "select", options: ["fixed", "relative", "content"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof TextField>

export default meta

type Story = StoryObj<typeof meta>

// A controlled, live example — owns its own text state so `value` +
// `onChange` drive the field from real typing, not a fixed defaultValue
// snapshot.
const LiveTextField = () => {
  const [text, setText] = useState("")
  return (
    <Stack gap="var(--lq-space-8)">
      <TextField aria-label="Controlled field" variant="rounded" value={text} onChange={setText} placeholder="Type…" />
      <Caption>{text || "(empty)"}</Caption>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders TextFields 1:1 with the engine;
    // layout and prose come only from sanctioned story-kit primitives (ADR-0020).
    // Full-width sections use Block so each field reveals its own fill behaviour.
    <Stack>
      <StoryBlock
        title="Styles"
        details="Four variant styles — automatic and plain (bare containers), rounded (translucent glass rect), prominent (full-pill glass)."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <TextField aria-label="Automatic" variant="automatic" placeholder="Placeholder" />
              <Caption>automatic</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField aria-label="Plain" variant="plain" placeholder="Placeholder" />
              <Caption>plain</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField aria-label="Rounded" variant="rounded" placeholder="Placeholder" />
              <Caption>rounded</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField aria-label="Prominent" variant="prominent" placeholder="Placeholder" />
              <Caption>prominent</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Content"
        details="Single-line, secure (masked dots), and multiline configurations — multiline shown in both rounded and prominent variants."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <TextField aria-label="Editable" variant="rounded" defaultValue="Editable" />
              <Caption>single-line</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Password"
                variant="rounded"
                secure
                defaultValue="password"
                placeholder="Password"
              />
              <Caption>secure</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Multiline"
                variant="rounded"
                multiline
                lineLimit={{ min: 4, max: 10 }}
                defaultValue={"Line one\nLine two\nLine three\nLine four"}
                placeholder="Multiline"
              />
              <Caption>multiline · rounded</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Prominent multiline"
                variant="prominent"
                multiline
                lineLimit={{ min: 4, max: 10 }}
                defaultValue={"Line one\nLine two\nLine three\nLine four"}
                placeholder="Multiline"
              />
              <Caption>multiline · prominent</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Layout"
        details="Distribution modes (fill vs fit width) and height sizing modes (fixed, relative, content) for multiline fields."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Block>
                <TextField aria-label="Fill" variant="rounded" placeholder="fill — fills container" />
              </Block>
              <Caption>distribution: fill (default)</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Block>
                <TextField aria-label="Fit hug" variant="rounded" distribution="fit" placeholder="fit — hugs content" />
              </Block>
              <Caption>distribution: fit</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Fixed rounded"
                variant="rounded"
                multiline
                sizing="fixed"
                lineLimit={{ min: 2, max: 5 }}
                defaultValue={"Fixed — locked to min rows\nthen scrolls\nextra line\nanother line"}
              />
              <Caption>sizing: fixed — locks to min rows, then scrolls</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Relative rounded"
                variant="rounded"
                multiline
                sizing="relative"
                lineLimit={{ min: 2, max: 5 }}
                defaultValue={"Relative — grows to max rows\nthen scrolls"}
              />
              <Caption>sizing: relative — grows to max rows, then scrolls</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Content prominent"
                variant="prominent"
                multiline
                sizing="content"
                lineLimit={{ min: 2, max: 4 }}
                defaultValue={"Content — grows to fit\nevery line\nwith no cap"}
              />
              <Caption>sizing: content — grows to fit every line</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="States & Content"
        details="Enabled and disabled field shells — disabled dims the glass and blocks all text input."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <TextField aria-label="Enabled" variant="rounded" placeholder="Enabled" />
              <Caption>enabled</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField aria-label="Disabled" variant="rounded" disabled placeholder="Disabled" />
              <Caption>disabled</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="All 13 system tints on the caret and selection accent — each field seeded with 'Aa' to show the accent colour."
      >
        <Block>
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <Stack key={tint} gap="var(--lq-space-8)">
                <TextField aria-label={`${tint} tint`} variant="rounded" tint={tint} defaultValue="Aa" />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled field — value + onChange round-trip through parent state; the caption mirrors the committed text."
      >
        <Block>
          <LiveTextField />
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
