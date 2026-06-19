import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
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
    variant: { control: "select", options: ["automatic", "plain", "rounded", "prominent"] },
    display: { control: "select", options: ["block", "inline-block"] },
    sizing: { control: "select", options: ["fixed", "relative", "content"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof TextField>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders TextFields 1:1 with the engine;
    // layout and prose come only from sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <SectionCard>
        <StorySection title="Styles">
          {/* The variant family: automatic/plain are bare text containers (no
              glass); rounded draws the translucent-glass rounded-rect (default);
              prominent is the full-pill glass "main field" (use 1–2 per screen). */}
          <Stack gap="var(--lq-space-12)">
            <Row gap="var(--lq-space-12)">
              <Caption>automatic</Caption>
              <TextField aria-label="Automatic" variant="automatic" placeholder="Placeholder" />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>plain</Caption>
              <TextField aria-label="Plain" variant="plain" placeholder="Placeholder" />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>rounded</Caption>
              <TextField aria-label="Rounded" variant="rounded" placeholder="Placeholder" />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>prominent</Caption>
              <TextField aria-label="Prominent" variant="prominent" placeholder="Placeholder" />
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Content">
          {/* Single-line, secure (masked dots), and multiline variants.
              Mirrors the sim Content section light + dark. */}
          <Stack gap="var(--lq-space-12)">
            <TextField aria-label="Editable" variant="rounded" defaultValue="Editable" />
            <TextField aria-label="Password" variant="rounded" secure defaultValue="password" placeholder="Password" />
            <TextField
              aria-label="Multiline"
              variant="rounded"
              multiline
              lineLimit={{ min: 4, max: 10 }}
              defaultValue={"Line one\nLine two\nLine three\nLine four"}
              placeholder="Multiline"
            />
            <TextField
              aria-label="Prominent multiline"
              variant="prominent"
              multiline
              lineLimit={{ min: 4, max: 10 }}
              defaultValue={"Line one\nLine two\nLine three\nLine four"}
              placeholder="Multiline"
            />
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Layout">
          {/* Each display demo sits in a full-width Block (plain block flow) so the
              field reveals its own display behaviour — Stack / Row are flex and
              would force both to one shared width, hiding the difference. */}
          <Caption>Display — block (the default) fills the container; inline-block hugs its content.</Caption>
          <Block>
            <TextField aria-label="Block fill" variant="rounded" placeholder="Block — fills container" />
          </Block>
          <Block>
            <TextField
              aria-label="Inline hug"
              variant="rounded"
              display="inline-block"
              placeholder="inline-block — hugs content"
            />
          </Block>

          {/* Multiline height: fixed locks to lineLimit.min rows + scroll; relative
              grows min→max then scrolls; content grows to fit all (Chromium 123+/
              Safari 18.4+ via field-sizing). Type to see them grow. */}
          <Caption>Height — fixed locks to the min rows; relative grows then scrolls; content grows to fit all.</Caption>
          <Stack gap="var(--lq-space-12)">
            <TextField
              aria-label="Fixed rounded"
              variant="rounded"
              multiline
              sizing="fixed"
              lineLimit={{ min: 2, max: 5 }}
              defaultValue={"Fixed — locked to min rows\nthen scrolls\nextra line\nanother line"}
            />
            <TextField
              aria-label="Relative rounded"
              variant="rounded"
              multiline
              sizing="relative"
              lineLimit={{ min: 2, max: 5 }}
              defaultValue={"Relative — grows to max rows\nthen scrolls"}
            />
            <TextField
              aria-label="Content prominent"
              variant="prominent"
              multiline
              sizing="content"
              lineLimit={{ min: 2, max: 4 }}
              defaultValue={"Content — grows to fit\nevery line\nwith no cap"}
            />
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="States & Content">
          {/* Enabled and disabled field shells. Mirrors the sim States section
              light + dark. */}
          <Stack gap="var(--lq-space-12)">
            <TextField aria-label="Enabled" variant="rounded" placeholder="Enabled" />
            <TextField aria-label="Disabled" variant="rounded" disabled placeholder="Disabled" />
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* The caret / selection accent across all thirteen LiquidColor tints.
              Mirrors the sim Tint palette section — 2-column grid with seeded
              content "Aa" per cell to match refs/sim/text-field/light/tint-palette--grid.png.
              colSize="1fr" gives equal-width columns so each field fills its cell. */}
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <TextField key={tint} aria-label={`${tint} tint`} variant="rounded" tint={tint} defaultValue="Aa" />
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
