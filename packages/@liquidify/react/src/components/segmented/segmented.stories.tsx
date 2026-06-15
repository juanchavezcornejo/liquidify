import { Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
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
const ABC: SegmentedItem[] = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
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

const SIZES = ["mini", "small", "regular", "large", "xlarge"] as const

const meta = {
  title: "Controls/Segmented",
  component: Segmented,
  args: { "aria-label": "View", items: COUNT_3 },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    size: { control: "select", options: SIZES },
  },
} satisfies Meta<typeof Segmented>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Segmenteds 1:1 with the engine;
    // layout and prose come only from the sanctioned story-kit primitives
    // (ADR-0020). Providers (<Theme>) wrap to flip light/dark scopes.
    <Stack>
      <StorySection title="States & Content">
        <Stack gap="var(--lq-space-8)">
          <Caption>Rest and disabled (the whole control dimmed and greyed, like Toggle / Slider).</Caption>
          <Row gap="var(--lq-space-12)">
            <Segmented aria-label="3 segments" items={COUNT_3} defaultValue="week" />
            <Segmented aria-label="Disabled" items={COUNT_3} defaultValue="week" disabled />
          </Row>
        </Stack>
      </StorySection>

      {/*
        Dark scheme: the engine resolves light/dark via <Theme>, which owns
        `color-scheme` for every `light-dark(...)` token — `emulateMedia` alone
        can't flip it. Nesting <Theme type="dark"> overrides the global light
        decorator (innermost wins) so the catalog shows both schemes 1:1,
        matching the reference. No inline styling — provider wrapping only.
      */}
      <Theme type="dark">
        <StorySection title="States & Content">
          <Stack gap="var(--lq-space-8)">
            <Caption>Dark scheme — rest and disabled.</Caption>
            <Row gap="var(--lq-space-12)">
              <Segmented aria-label="Dark rest" items={COUNT_3} defaultValue="week" />
              <Segmented aria-label="Dark disabled" items={COUNT_3} defaultValue="week" disabled />
            </Row>
          </Stack>
        </StorySection>
      </Theme>

      {/* Counts (2 / 3 / 5) — titled with the sanctioned "Content" vocabulary
          (story_sections / STORY_SECTION_VOCAB); the caption carries the intent. */}
      <StorySection title="Content">
        <Stack gap="var(--lq-space-8)">
          <Caption>Equal-width segments — 2, 3, and 5 counts.</Caption>
          <Segmented aria-label="Two-up" items={COUNT_2} />
          <Segmented aria-label="Three-up" items={COUNT_3} defaultValue="week" />
          <Segmented aria-label="Five-up" items={COUNT_5} defaultValue="3" />
        </Stack>
      </StorySection>

      <StorySection title="Styles">
        <Stack gap="var(--lq-space-8)">
          <Caption>Text segments vs icon-only segments — same equal-width geometry.</Caption>
          <Segmented aria-label="Text segments" items={COUNT_3} defaultValue="week" />
          <Segmented aria-label="Icon segments" items={ICONS} />
        </Stack>
      </StorySection>

      <StorySection title="Sizes">
        <Stack gap="var(--lq-space-8)">
          <Caption>
            All five — mini · small · regular · large · xlarge. The box scales; the label size stays constant.
          </Caption>
          {SIZES.map((size) => (
            <Row key={size} gap="var(--lq-space-8)">
              <Segmented aria-label={`${size} segmented`} items={ABC} size={size} defaultValue="a" />
            </Row>
          ))}
        </Stack>
      </StorySection>
    </Stack>
  ),
}
