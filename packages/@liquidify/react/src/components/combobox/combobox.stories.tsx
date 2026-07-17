"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Stack, StoryBlock } from "../../story-kit"
// TEMPORARY (phase-5 staging): the component CSS lives in the git-tracked
// staging file src/styles/phase5/combobox.css until the serial lander merges it
// into the aggregate src/styles.css. Imported here so local Storybook / e2e
// renders are styled without touching a shared file; the lander removes both
// this import and the staging file.
import "../../styles/phase5/combobox.css"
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
    </Stack>
  ),
}
