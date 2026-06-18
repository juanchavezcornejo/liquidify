import type { Meta, StoryObj } from "@storybook/react"
import { Caption, Row, Stack, StorySection } from "../../story-kit"
import { Picker, type PickerItem } from "./picker"

// Stub stories — will be fleshed out in the implementation phase.

const COLORS: PickerItem[] = [
  { value: "red", label: "Red" },
  { value: "orange", label: "Orange" },
  { value: "yellow", label: "Yellow" },
  { value: "green", label: "Green" },
  { value: "blue", label: "Blue" },
  { value: "purple", label: "Purple" },
]

const meta = {
  title: "Controls/Picker",
  component: Picker,
  args: { "aria-label": "Color", items: COLORS },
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
          <Row gap="var(--lq-space-12)">
            <Picker aria-label="Color" items={COLORS} defaultValue="blue" />
            <Picker aria-label="Disabled" items={COLORS} defaultValue="blue" disabled />
          </Row>

          <Caption>Inline — full vertical list with a sliding glass pill indicator.</Caption>
          <Row gap="var(--lq-space-12)">
            <Picker aria-label="Inline color" items={COLORS} style="inline" defaultValue="green" />
          </Row>

          <Caption>Palette — horizontal segmented pill group.</Caption>
          <Row gap="var(--lq-space-12)">
            <Picker aria-label="Palette color" items={COLORS.slice(0, 4)} style="palette" defaultValue="red" />
          </Row>
        </Stack>
      </StorySection>

      <StorySection title="States & Content">
        <Stack gap="var(--lq-space-16)">
          <Caption>Menu open state — the frosted-glass listbox panel.</Caption>
          <Picker aria-label="Open menu" items={COLORS} defaultValue="blue" />

          <Caption>Navigation link — disclosure row opening a listbox sheet.</Caption>
          <Picker aria-label="Navigation link" items={COLORS} style="navigationLink" defaultValue="red" />

          <Caption>Wheel — scroll-snap drum with center glass band.</Caption>
          <Picker aria-label="Wheel picker" items={COLORS} style="wheel" defaultValue="yellow" />
        </Stack>
      </StorySection>
    </Stack>
  ),
}
