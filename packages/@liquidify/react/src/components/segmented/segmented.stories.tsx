import { Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_TINTS } from "../../liquid-component-props"
import { Caption, Row, Stack, StorySection } from "../../story-kit"
import { Segmented, type SegmentedItem } from "./segmented"

const COUNT_2: SegmentedItem[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
]
const COUNT_3: SegmentedItem[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
]
const COUNT_5: SegmentedItem[] = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
]
// Icon-only segments — abstract glyphs (list · grid · rows) keep v1 text-free
// without pulling an icon dependency; each carries an accessible name via the
// item label so the radio name still reads.
const ICONS: SegmentedItem[] = [
  {
    value: "list",
    label: (
      <span role="img" aria-label="List">
        ≡
      </span>
    ),
  },
  {
    value: "grid",
    label: (
      <span role="img" aria-label="Grid">
        ▦
      </span>
    ),
  },
  {
    value: "rows",
    label: (
      <span role="img" aria-label="Rows">
        ☰
      </span>
    ),
  },
]

const meta = {
  title: "Controls/Segmented",
  component: Segmented,
  args: { "aria-label": "View", items: COUNT_3 },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    size: { control: "select", options: ["small", "regular"] },
    tint: { control: "select", options: LIQUID_TINTS },
  },
} satisfies Meta<typeof Segmented>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Segmenteds 1:1 with the engine;
    // layout and prose come only from the sanctioned story-kit primitives
    // (ADR-0020).
    <Stack>
      <StorySection title="States & Content">
        <Stack gap="var(--lq-space-8)">
          <Segmented aria-label="2 segments" items={COUNT_2} />
          <Segmented aria-label="3 segments" items={COUNT_3} defaultValue="week" />
          <Segmented aria-label="5 segments" items={COUNT_5} defaultValue="3" />
        </Stack>
      </StorySection>

      {/*
        Dark scheme: the engine resolves light/dark via <Theme>, which owns
        `color-scheme` for every `light-dark(...)` token — `emulateMedia` alone
        can't flip it. Nesting <Theme type="dark"> here overrides the global
        light decorator (innermost wins) so the catalog shows both schemes 1:1,
        matching the reference. No inline styling — provider wrapping only.
      */}
      <Theme type="dark">
        <StorySection title="States & Content">
          <Stack gap="var(--lq-space-8)">
            <Segmented aria-label="Dark 2 segments" items={COUNT_2} />
            <Segmented aria-label="Dark 3 segments" items={COUNT_3} defaultValue="week" />
            <Segmented aria-label="Dark disabled" items={COUNT_3} defaultValue="week" disabled />
          </Stack>
        </StorySection>
      </Theme>

      <StorySection title="Content">
        <Stack gap="var(--lq-space-8)">
          <Caption>Icon-only segments — same equal-width geometry, no text labels.</Caption>
          <Segmented aria-label="Layout" items={ICONS} />
        </Stack>
      </StorySection>

      <StorySection title="States & Content">
        <Row gap="var(--lq-space-12)">
          <Segmented aria-label="Enabled" items={COUNT_3} defaultValue="week" />
          <Segmented aria-label="Disabled" items={COUNT_3} defaultValue="week" disabled />
        </Row>
      </StorySection>

      <StorySection title="Sizes">
        {(["small", "regular"] as const).map((size) => (
          <Row key={size} gap="var(--lq-space-8)">
            <Segmented aria-label={`${size} segmented`} items={COUNT_3} size={size} defaultValue="week" />
          </Row>
        ))}
      </StorySection>

      <StorySection title="Tint palette">
        {LIQUID_TINTS.map((tint) => (
          <Segmented key={tint} aria-label={`${tint} ring`} items={COUNT_2} tint={tint} />
        ))}
      </StorySection>

      <StorySection title="Content">
        <Stack gap="var(--lq-space-8)">
          <Caption>
            A live segmented control — select a segment to see the indicator glide: the neutral pill lifts into a
            translucent, velocity-stretched glass form that elongates along the travel at peak speed, then settles
            opaque on the destination. Drag the active pill to scrub it.
          </Caption>
          <Segmented aria-label="Interactive segmented" items={COUNT_3} defaultValue="week" />
        </Stack>
      </StorySection>

      <StorySection title="Layout">
        <Row gap="var(--lq-space-12)">
          <Caption>View</Caption>
          <Segmented aria-label="View mode" items={COUNT_3} defaultValue="day" />
        </Row>
      </StorySection>
    </Stack>
  ),
}
