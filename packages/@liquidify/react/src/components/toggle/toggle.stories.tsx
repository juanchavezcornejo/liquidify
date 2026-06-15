import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StorySection } from "../../story-kit"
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
      <StorySection title="States & Content">
        <Toggle aria-label="Off" />
        <Toggle aria-label="On" defaultChecked />
        <Toggle aria-label="Disabled off" disabled />
        <Toggle aria-label="Disabled on" disabled defaultChecked />
      </StorySection>

      <StorySection title="Content">
        <Stack gap="var(--lq-space-8)">
          <Caption>
            A live switch — flip it to see the flood / slide / contract spring: the thumb floods to a circular glass
            lens, slides to the far side, and contracts back opaque as the accent fill follows.
          </Caption>
          <Toggle aria-label="Interactive switch" defaultChecked />
        </Stack>
      </StorySection>

      <StorySection title="Tint palette">
        {LIQUID_COLORS.map((tint) => (
          <Toggle key={tint} aria-label={`${tint} on`} tint={tint} defaultChecked />
        ))}
      </StorySection>

      <StorySection title="Layout">
        <Row gap="var(--lq-space-12)">
          <Caption>Wi-Fi</Caption>
          <Toggle aria-label="Wi-Fi" defaultChecked />
        </Row>
      </StorySection>
    </Stack>
  ),
}
