"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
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
    clearable: { control: "boolean" },
    type: { control: "select", options: ["text", "search", "email", "tel", "url", "password"] },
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

// The search field, composed from the one field: leading glyph, native search
// type, in-field clear, Enter-submits. No separate SearchField component exists
// — `.searchable` is a SwiftUI container modifier, not a control.
const LiveSearchField = () => {
  const [query, setQuery] = useState("Gauge")
  const [submitted, setSubmitted] = useState("")
  return (
    <Stack gap="var(--lq-space-8)">
      <TextField
        aria-label="Search components"
        variant="prominent"
        type="search"
        icon={<Icon name="search" />}
        clearable
        clearLabel="Clear search"
        placeholder="Search components"
        value={query}
        onChange={setQuery}
        onSubmit={setSubmitted}
      />
      <Caption>{submitted === "" ? "press Enter to submit · Escape clears" : `submitted: ${submitted}`}</Caption>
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
                minLines={4}
                maxLines={10}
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
                minLines={4}
                maxLines={10}
                defaultValue={"Line one\nLine two\nLine three\nLine four"}
                placeholder="Multiline"
              />
              <Caption>multiline · prominent</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Search"
                variant="rounded"
                type="search"
                icon={<Icon name="search" />}
                clearable
                clearLabel="Clear search"
                defaultValue="Gauge"
                placeholder="Search components"
              />
              <Caption>search — icon + clearable + type="search"</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Search notes"
                variant="rounded"
                multiline
                icon={<Icon name="search" />}
                clearable
                clearLabel="Clear search notes"
                minLines={2}
                maxLines={4}
                defaultValue={"Both slots work on the\nmultiline branch too"}
              />
              <Caption>multiline · icon + clearable (slots pin to the first row)</Caption>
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
                minLines={2}
                maxLines={5}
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
                minLines={2}
                maxLines={5}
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
                minLines={2}
                maxLines={4}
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
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Clearable empty"
                variant="rounded"
                clearable
                clearLabel="Clear text"
                placeholder="Clearable, empty"
              />
              <Caption>clearable · empty — no clear button</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Clearable filled"
                variant="rounded"
                clearable
                clearLabel="Clear text"
                defaultValue="Some text"
              />
              <Caption>clearable · filled — clear button visible</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <TextField
                aria-label="Clearable read-only"
                variant="rounded"
                clearable
                clearLabel="Clear text"
                readOnly
                defaultValue="Read-only"
              />
              <Caption>clearable · readOnly — no clear button (the value cannot be mutated)</Caption>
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
          <Stack gap="var(--lq-space-12)">
            <LiveTextField />
            <LiveSearchField />
          </Stack>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}
