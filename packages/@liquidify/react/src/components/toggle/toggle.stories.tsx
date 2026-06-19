import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Toggle } from "./toggle"

const meta = {
  title: "Controls/Toggle",
  component: Toggle,
  args: { "aria-label": "Setting" },
  argTypes: {
    checked: { control: "boolean" },
    defaultChecked: { control: "boolean" },
    disabled: { control: "boolean" },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Toggle>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Toggles 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <SectionCard>
        <StorySection title="States & Content">
          {/* Vertical list with a leading text label per row — mirrors the iOS
              sim switch-states--default cell. Row gap via the toggle row-gap
              token so spacing stays in sync with the token vocabulary. */}
          <Stack gap="var(--lq-toggle-row-gap)">
            <Row gap="var(--lq-space-12)" justify="var(--lq-toggle-row-justify)">
              <Caption>On</Caption>
              <Toggle aria-label="On" defaultChecked />
            </Row>
            <Row gap="var(--lq-space-12)" justify="var(--lq-toggle-row-justify)">
              <Caption>Off</Caption>
              <Toggle aria-label="Off" />
            </Row>
            <Row gap="var(--lq-space-12)" justify="var(--lq-toggle-row-justify)">
              <Caption>Disabled on</Caption>
              <Toggle aria-label="Disabled on" disabled defaultChecked />
            </Row>
            <Row gap="var(--lq-space-12)" justify="var(--lq-toggle-row-justify)">
              <Caption>Disabled off</Caption>
              <Toggle aria-label="Disabled off" disabled />
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Button style">
          {/* Button-variant glass capsule (SwiftUI .toggleStyle(.button)):
              the whole pill fills with the tint accent when on; no sliding
              thumb. Each button carries an icon glyph + text label inside the
              capsule (the children prop), matching the iOS sim
              button-style--default.png "B Bold · I Italic · U Off" row.
              aria-label is the accessible name; children is the visual content. */}
          <Row gap="var(--lq-space-12)">
            <Toggle aria-label="Bold" variant="button" defaultChecked>
              B Bold
            </Toggle>
            <Toggle aria-label="Italic" variant="button">
              I Italic
            </Toggle>
            <Toggle aria-label="Underline" variant="button" disabled>
              U Off
            </Toggle>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* 4-per-row adaptive grid — matches the iOS TintSweep(minWidth: 64)
              4-column layout visible in the sim tint-palette cells. */}
          <Grid cols={4} gap="var(--lq-space-12)">
            {LIQUID_COLORS.map((tint) => (
              <Toggle key={tint} aria-label={`${tint} on`} tint={tint} defaultChecked />
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
