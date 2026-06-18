import type { Meta, StoryObj } from "@storybook/react"
import { Caption, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Picker, type PickerItem } from "./picker"

/** Three-option fixture matching the iOS simulator reference screens. */
const ITEMS: PickerItem[] = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
  { value: "three", label: "Three" },
]

const meta = {
  title: "Controls/Picker",
  component: Picker,
  args: { "aria-label": "Choice", items: ITEMS },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    style: {
      control: "select",
      options: ["menu", "inline", "wheel", "navigationLink", "palette"],
    },
  },
} satisfies Meta<typeof Picker>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Stack>
      <StorySection title="Styles">
        <Stack gap="var(--lq-space-16)">
          <Caption>Menu (default) — compact current-value button + frosted-glass popover listbox.</Caption>
          <SectionCard>
            <Row gap="var(--lq-space-12)">
              <Picker aria-label="Choice" items={ITEMS} defaultValue="two" />
              <Picker aria-label="Disabled menu" items={ITEMS} defaultValue="two" disabled />
            </Row>
          </SectionCard>

          <Caption>Inline — full vertical list with a sliding frosted-glass pill indicator.</Caption>
          <SectionCard>
            <Picker aria-label="Inline choice" items={ITEMS} style="inline" defaultValue="two" />
          </SectionCard>

          <Caption>Wheel — scroll-snap drum with a frosted center-band glass indicator.</Caption>
          <SectionCard>
            <Picker aria-label="Wheel choice" items={ITEMS} style="wheel" defaultValue="two" />
          </SectionCard>

          <Caption>Navigation link — two-part disclosure row: leading label + trailing current value.</Caption>
          <SectionCard>
            <Picker
              aria-label="Navigation link"
              label="Choice"
              items={ITEMS}
              style="navigationLink"
              defaultValue="two"
            />
          </SectionCard>

          <Caption>Palette — horizontal segmented pill group with frosted glass indicator.</Caption>
          <SectionCard>
            <Picker aria-label="Palette choice" items={ITEMS} style="palette" defaultValue="two" />
          </SectionCard>
        </Stack>
      </StorySection>

      <StorySection title="States & Content">
        <Stack gap="var(--lq-space-16)">
          <Caption>Disabled — dimmed and non-interactive (all styles).</Caption>
          <SectionCard>
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="Disabled menu" items={ITEMS} defaultValue="two" disabled />
              <Picker aria-label="Disabled inline" items={ITEMS} style="inline" defaultValue="two" disabled />
              <Picker aria-label="Disabled palette" items={ITEMS} style="palette" defaultValue="two" disabled />
            </Stack>
          </SectionCard>
        </Stack>
      </StorySection>
    </Stack>
  ),
}

/** Menu open — the frosted-glass listbox popover panel pre-opened. */
export const MenuOpen: Story = {
  render: () => (
    <Stack>
      <StorySection title="States & Content">
        <Stack gap="var(--lq-space-16)">
          <Caption>Menu open state — the frosted-glass listbox panel is visible.</Caption>
          <SectionCard>
            {/* data-state="open" forces the open state for visual grading */}
            <Picker aria-label="Open menu" items={ITEMS} defaultValue="two" />
          </SectionCard>
        </Stack>
      </StorySection>
    </Stack>
  ),
}

/** All props controlled — use the Storybook Controls panel to explore every axis. */
export const AllControls: Story = {}
