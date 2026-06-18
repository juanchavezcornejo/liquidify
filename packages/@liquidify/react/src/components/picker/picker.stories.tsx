"use client"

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

/**
 * Default story — each picker style in its own section so no section is
 * cropped above the fold in the screenshot viewport.
 */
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

          <Caption>Navigation link — two-part disclosure row: leading accent label + trailing current value.</Caption>
          <SectionCard>
            <Picker
              aria-label="Navigation link"
              label="Choice"
              items={ITEMS}
              style="navigationLink"
              defaultValue="two"
            />
          </SectionCard>
        </Stack>
      </StorySection>
    </Stack>
  ),
}

/**
 * Inline — full vertical list with a sliding frosted-glass pill indicator.
 * Rendered in its own story so the full height is captured without cropping.
 */
export const StylesInline: Story = {
  render: () => (
    <Stack>
      <StorySection title="Styles">
        <Stack gap="var(--lq-space-16)">
          <Caption>Inline — full vertical list with a sliding frosted-glass pill indicator.</Caption>
          <SectionCard>
            <Picker aria-label="Inline choice" items={ITEMS} style="inline" defaultValue="two" />
          </SectionCard>
        </Stack>
      </StorySection>
    </Stack>
  ),
}

/**
 * Wheel — scroll-snap drum with a full-width frosted center-band glass indicator.
 * Rendered in its own story so the drum height is captured without cropping.
 */
export const StylesWheel: Story = {
  render: () => (
    <Stack>
      <StorySection title="Styles">
        <Stack gap="var(--lq-space-16)">
          <Caption>
            Wheel — scroll-snap drum with a frosted center-band glass indicator spanning the card width.
          </Caption>
          <SectionCard>
            <Picker aria-label="Wheel choice" items={ITEMS} style="wheel" defaultValue="two" />
          </SectionCard>
        </Stack>
      </StorySection>
    </Stack>
  ),
}

/**
 * Palette — horizontal segmented pill group with frosted glass indicator.
 * Uses an outline SectionCard so the diagonal canvas shows through the card
 * boundary (matches the iOS grouped list palette section appearance).
 */
export const StylesPalette: Story = {
  render: () => (
    <Stack>
      <StorySection title="Styles">
        <Stack gap="var(--lq-space-16)">
          <Caption>Palette — horizontal segmented pill group with frosted glass indicator.</Caption>
          <SectionCard variant="outline">
            <Picker aria-label="Palette choice" items={ITEMS} style="palette" defaultValue="two" />
          </SectionCard>
        </Stack>
      </StorySection>
    </Stack>
  ),
}

/**
 * Menu open — the frosted-glass listbox popover panel pre-opened.
 *
 * A stateful wrapper forces the menu open on mount so the popover panel is
 * visible in the screenshot without requiring a user interaction.
 */
export const MenuOpen: Story = {
  render: () => (
    <Stack>
      <StorySection title="States & Content">
        <Stack gap="var(--lq-space-16)">
          <Caption>Menu open state — the frosted-glass listbox panel is visible.</Caption>
          <SectionCard>
            {/* defaultOpen forces the popover panel to render for visual grading */}
            <Picker aria-label="Open menu" items={ITEMS} defaultValue="two" defaultOpen />
          </SectionCard>
        </Stack>
      </StorySection>
    </Stack>
  ),
}

export const StateDisabled: Story = {
  render: () => (
    <Stack>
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

/** All props controlled — use the Storybook Controls panel to explore every axis. */
export const AllControls: Story = {
  render: (args) => (
    <Stack>
      <StorySection title="Content">
        <SectionCard>
          <Picker {...args} />
        </SectionCard>
      </StorySection>
    </Stack>
  ),
}
