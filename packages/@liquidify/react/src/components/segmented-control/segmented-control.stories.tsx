import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { Block, Caption, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { SegmentedControl, type SegmentedControlItem } from "./segmented-control"

const COUNT_2: SegmentedControlItem[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
]
const COUNT_3: SegmentedControlItem[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
]
const COUNT_5: SegmentedControlItem[] = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
]
const ABC: SegmentedControlItem[] = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
]
// Icon-only segments — rendered via the named-glyph Icon registry (LQ-710)
// so glyph shapes match the iOS sim reference (refs/sim/segmented-control/light/icons--default.png).
// Each item carries an accessible name via aria-label on the Icon so the
// radio segment announces correctly without visible text.
const ICONS: SegmentedControlItem[] = [
  {
    value: "list",
    label: <Icon name="list-bullet" aria-label="List" aria-hidden={undefined} />,
  },
  {
    value: "grid",
    label: <Icon name="square-grid-2x2" aria-label="Grid" aria-hidden={undefined} />,
  },
  {
    value: "rows",
    label: <Icon name="rectangle-grid-1x2" aria-label="Rows" aria-hidden={undefined} />,
  },
]

// All five canonical sizes — used in argTypes for manual Controls-addon testing.
const ALL_SIZES = ["mini", "small", "regular", "large", "xlarge"] as const
// Reference-differentiated subset (iOS only differentiates Regular and Large).
// The Sizes story section sweeps this subset to maintain a comparable grading
// target per the sim-brief mapping (refs/sim/segmented-control/light/sizes--default.png).
const SIZES = ["regular", "large"] as const

const meta = {
  title: "Controls/SegmentedControl",
  component: SegmentedControl,
  args: { "aria-label": "View", items: COUNT_3 },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    display: { control: "select", options: ["inline-block", "block"] },
    size: { control: "select", options: ALL_SIZES },
  },
} satisfies Meta<typeof SegmentedControl>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders SegmentedControls 1:1 with the engine;
    // layout and prose come only from the sanctioned story-kit primitives
    // (ADR-0020). Each section sits in a full-width SectionCard so the page reads
    // uniformly with Button / Toggle. The card fill is transparent (hairline
    // border only), so the diagonal canvas backdrop still shows through and the
    // indicator's glass refraction reads. Light/dark scopes come from Storybook's
    // global Theme decorator (glassRootDecorator) — the page never nests its own
    // <Theme>.
    <Stack>
      <SectionCard>
        <StorySection title="States & Content">
          <Stack gap="var(--lq-space-8)">
            <Caption>Rest and disabled (the whole control dimmed and greyed, like Toggle / Slider).</Caption>
            <Row gap="var(--lq-space-12)">
              <SegmentedControl aria-label="3 segments" items={COUNT_3} defaultValue="week" />
              <SegmentedControl aria-label="Disabled" items={COUNT_3} defaultValue="week" disabled />
            </Row>
            <Caption>
              2-segment (On / Off) and 5-segment (1–5) counts — the indicator glass refraction reads against the
              diagonal backdrop through the card.
            </Caption>
            <Stack gap="var(--lq-space-8)">
              <SegmentedControl aria-label="On Off" items={COUNT_2} defaultValue="on" />
              <SegmentedControl aria-label="1 to 5" items={COUNT_5} defaultValue="3" />
            </Stack>
          </Stack>
        </StorySection>
      </SectionCard>

      {/* Counts (2 / 3 / 5) and icon-only segments — all under the "Content"
          vocabulary (story_sections / STORY_SECTION_VOCAB). Icon segments are
          merged here (not in a separate "Styles" section) so the section aligns
          with the sim-brief Content section identity. */}
      <SectionCard>
        <StorySection title="Content">
          <Stack gap="var(--lq-space-8)">
            <Caption>Equal-width text segments (2, 3, and 5) and icon-only segments.</Caption>
            <Stack gap="var(--lq-space-8)">
              <SegmentedControl aria-label="Two-up" items={COUNT_2} />
              <SegmentedControl aria-label="Three-up" items={COUNT_3} defaultValue="week" />
              <SegmentedControl aria-label="Five-up" items={COUNT_5} defaultValue="3" />
              <SegmentedControl aria-label="Icon segments" items={ICONS} />
            </Stack>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Sizes">
          <Stack gap="var(--lq-space-8)">
            <Caption>
              Reference-differentiated sizes — regular and large. The box scales; the label size stays constant.
            </Caption>
            {SIZES.map((size) => (
              <Row key={size} gap="var(--lq-space-8)">
                <SegmentedControl aria-label={`${size} segmented control`} items={ABC} size={size} defaultValue="a" />
              </Row>
            ))}
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Layout">
          {/* Each demo sits in a full-width Block (plain block flow) so the
              control reveals its own display behaviour — Stack / Row are flex and
              would force both to one shared width, hiding the difference. */}
          <Caption>Display mode — block (the default) fills the container; inline-block hugs its content.</Caption>
          <Block>
            <SegmentedControl aria-label="Block fill" items={COUNT_3} defaultValue="week" />
          </Block>
          <Block>
            <SegmentedControl aria-label="Hug content" items={COUNT_3} defaultValue="week" display="inline-block" />
          </Block>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
