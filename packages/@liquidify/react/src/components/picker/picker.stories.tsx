"use client"

import type { Meta, StoryObj } from "@storybook/react"
import type { CSSProperties } from "react"
import { Icon } from "../../icon"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Picker, type PickerItem } from "./picker"

/** Three-option fixture matching the iOS simulator reference screens. */
const ITEMS: PickerItem[] = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
  { value: "three", label: "Three" },
]

/** Long numeric fixture so the wheel drum's depth falloff is visible. */
const WHEEL_ITEMS: PickerItem[] = Array.from({ length: 30 }, (_, n) => ({
  value: String(n),
  label: String(n),
}))

/** Month fixture for the flexible-size wheel demo. */
const MONTHS: PickerItem[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((m) => ({ value: m.toLowerCase(), label: m }))

/** Palette fixtures — the palette style IS a SegmentedControl, so these mirror
 *  the SegmentedControl story counts (2 / 3 / 5 + icon-only). */
const PALETTE_2: PickerItem[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
]
const PALETTE_3: PickerItem[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
]
const PALETTE_5: PickerItem[] = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
]
// Icon-only segments — accessible name via aria-label on the Icon (mirrors the
// SegmentedControl ICONS fixture).
const PALETTE_ICONS: PickerItem[] = [
  { value: "list", label: <Icon name="list-bullet" aria-label="List" aria-hidden={undefined} /> },
  { value: "grid", label: <Icon name="square-grid-2x2" aria-label="Grid" aria-hidden={undefined} /> },
  { value: "rows", label: <Icon name="rectangle-grid-1x2" aria-label="Rows" aria-hidden={undefined} /> },
]

const meta = {
  title: "Controls/Picker",
  component: Picker,
  args: { "aria-label": "Choice", items: ITEMS },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Picker>

export default meta

type Story = StoryObj<typeof meta>

/**
 * Default — the menu Picker as a borderless Button: the current value plus a
 * trailing up/down arrows icon. Clicking blooms the frosted-glass listbox open
 * (the Motion "Bloom" animation); selecting, Escape, or an outside click
 * blooms it back closed.
 */
export const Default: Story = {
  render: () => (
    // Container shape mirrors the Button / Toggle pages (ADR-0020): outer Stack,
    // one SectionCard-wrapped StorySection per axis. Wheel / Palette / Layout are
    // placeholder sections — no examples yet.
    <Stack>
      <SectionCard>
        <StorySection title="Styles">
          <Row gap="var(--lq-space-12)">
            <Picker aria-label="Choice" items={ITEMS} defaultValue="two" />
            <Picker aria-label="Disabled choice" items={ITEMS} defaultValue="two" disabled />
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Wheel">
          {/* Drum: rows fade toward the edges, a rounded pill marks the centred
              row. Scroll with the mouse wheel / trackpad, or focus it and use
              ↑/↓ · Home/End. */}
          <Stack gap="var(--lq-space-24)">
            {/* Default — five-row drum, fills its parent's width. */}
            <Picker aria-label="Number" items={WHEEL_ITEMS} variant="wheel" defaultValue="13" />
            {/* Flexible — adopts the parent box's width and (via the
                --lq-picker-wheel-h token) height; rows + pill re-centre for it. */}
            <div
              style={
                {
                  width: "calc(var(--lq-space-56) * 5)",
                  "--lq-picker-wheel-h": "calc(var(--lq-space-56) * 7)",
                } as CSSProperties
              }
            >
              <Picker aria-label="Month" items={MONTHS} variant="wheel" defaultValue="may" />
            </div>
          </Stack>
        </StorySection>
      </SectionCard>

      {/* Palette — the SwiftUI `.palette` pickerStyle. It IS a SegmentedControl:
          the same glass track, magnifier indicator, motion, and keyboard map,
          driven through <Picker variant="palette">. Counts mirror the
          SegmentedControl Content section so the two read identically. */}
      <SectionCard>
        <StorySection title="Palette">
          <Stack gap="var(--lq-space-8)">
            <Caption>
              The palette style renders as a SegmentedControl — same glass track, magnifier indicator, and glide motion
              — just driven as a Picker. Equal-width segments (2 / 3 / 5), icon-only, and disabled.
            </Caption>
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="On Off" items={PALETTE_2} variant="palette" defaultValue="on" />
              <Picker aria-label="Period" items={PALETTE_3} variant="palette" defaultValue="week" />
              <Picker aria-label="One to five" items={PALETTE_5} variant="palette" defaultValue="3" />
              <Picker aria-label="View" items={PALETTE_ICONS} variant="palette" />
              <Picker aria-label="Disabled palette" items={PALETTE_3} variant="palette" defaultValue="week" disabled />
            </Stack>
          </Stack>
        </StorySection>
      </SectionCard>

      {/* Layout — the four `placement` corners of the menu bloom. The panel's
          matching corner seats on the trigger's same corner and the menu grows
          away from it. Shown open and fanned to the four outer corners (each
          cell anchored so its bloom points outward) so every direction reads
          clearly; the panels are portalled to <body> and bloom past the card. */}
      <SectionCard>
        <StorySection title="Layout">
          <Caption>
            Placement — the menu blooms from the corner it shares with the trigger: top-left (default) grows down-right,
            top-right grows down-left, bottom-left grows up-right, bottom-right grows up-left.
          </Caption>
          <div
            style={
              {
                padding: "calc(var(--lq-space-56) * 2)",
              } as CSSProperties
            }
          >
            <Grid cols={2} gap="calc(var(--lq-space-56) * 3)">
              <Picker
                aria-label="Bottom-right anchor"
                items={ITEMS}
                defaultValue="two"
                placement="bottom-right"
                defaultOpen
              />
              <Picker
                aria-label="Bottom-left anchor"
                items={ITEMS}
                defaultValue="two"
                placement="bottom-left"
                defaultOpen
              />
              <Picker
                aria-label="Top-right anchor"
                items={ITEMS}
                defaultValue="two"
                placement="top-right"
                defaultOpen
              />
              <Picker aria-label="Top-left anchor" items={ITEMS} defaultValue="two" placement="top-left" defaultOpen />
            </Grid>
          </div>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
