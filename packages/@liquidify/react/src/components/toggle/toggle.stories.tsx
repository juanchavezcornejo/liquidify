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
          <Stack gap="var(--lq-space-4)">
            <Row gap="var(--lq-space-12)">
              <Caption>On</Caption>
              <Toggle aria-label="On" defaultChecked />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>Off</Caption>
              <Toggle aria-label="Off" />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>Disabled on</Caption>
              <Toggle aria-label="Disabled on" disabled defaultChecked />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>Disabled off</Caption>
              <Toggle aria-label="Disabled off" disabled />
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Styles">
          <Row gap="var(--lq-space-12)">
            <Caption>Bold</Caption>
            <Toggle aria-label="Bold" defaultChecked />
            <Caption>Italic</Caption>
            <Toggle aria-label="Italic" />
            <Caption>Off</Caption>
            <Toggle aria-label="Off style" disabled />
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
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
