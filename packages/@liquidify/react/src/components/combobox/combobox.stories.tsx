"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Caption, Stack, StoryBlock } from "../../story-kit"
// TEMPORARY (phase-5 staging): the component CSS lives in the git-tracked
import { Combobox, type ComboboxItem } from "./combobox"

const FRUIT: ComboboxItem[] = [
  { id: "apple", value: "Apple" },
  { id: "banana", value: "Banana" },
  { id: "cherry", value: "Cherry" },
  { id: "date", value: "Date" },
  { id: "elderberry", value: "Elderberry" },
]

const meta = {
  title: "Controls/Combobox",
  component: Combobox,
  args: { "aria-label": "Fruit", items: FRUIT },
  argTypes: {
    autocomplete: { control: "select", options: ["list", "both", "none"] },
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
  },
} satisfies Meta<typeof Combobox>

export default meta

type Story = StoryObj<typeof meta>

// A controlled, live example — owns its own field-text state so `value` +
// `onChange` drive the typing/filter/commit round-trip from a real gesture,
// not a fixed defaultValue snapshot.
const LiveCombobox = () => {
  const [text, setText] = useState("")
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <Combobox
        aria-label="Fruit (controlled)"
        items={FRUIT}
        placeholder="Search fruit…"
        value={text}
        onChange={setText}
      />
      <Caption>{text || "(empty)"}</Caption>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: renders 1:1 with the engine (ADR-0020).
    <Stack>
      <StoryBlock
        title="States"
        details="Idle/closed, focused/closed, open-filtering, committed free text, committed option, no-matches, and a disabled field."
      >
        <Stack gap="var(--lq-space-16)">
          <Combobox aria-label="Fruit (idle)" items={FRUIT} placeholder="Search fruit…" />
          <Combobox aria-label="Fruit (disabled)" items={FRUIT} placeholder="Search fruit…" disabled />
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Content"
        details="The three autocomplete modes (list default, both inline tail, none static list)."
      >
        <Stack gap="var(--lq-space-16)">
          <Combobox aria-label="Fruit (list)" items={FRUIT} autocomplete="list" />
          <Combobox aria-label="Fruit (both)" items={FRUIT} autocomplete="both" />
          <Combobox aria-label="Fruit (none)" items={FRUIT} autocomplete="none" />
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled field — value + onChange round-trip through parent state; the caption mirrors the committed text."
      >
        <LiveCombobox />
      </StoryBlock>
    </Stack>
  ),
}
