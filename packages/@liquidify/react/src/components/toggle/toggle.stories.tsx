import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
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
      <StoryBlock
        title="States & Content"
        details="Four switch states — on, off, disabled-on, and disabled-off; the thumb translates and the track tints on the active state."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="On" defaultChecked />
            <Caption>on</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Off" />
            <Caption>off</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Disabled on" disabled defaultChecked />
            <Caption>disabled on</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Toggle aria-label="Disabled off" disabled />
            <Caption>disabled off</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Button style"
        details="Button toggleStyle — checked gets a translucent prominent fill, unchecked is borderless; shown in default (blue) and red tints."
      >
        <Stack gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)">
            <Row gap="var(--lq-space-12)">
              <Toggle aria-label="Bold" variant="button" defaultChecked>
                <Icon name="bold" />
                Bold
              </Toggle>
              <Toggle aria-label="Italic" variant="button">
                <Icon name="italic" />
                Italic
              </Toggle>
              <Toggle aria-label="Underline disabled checked" variant="button" disabled defaultChecked>
                <Icon name="underline" />
                Underline
              </Toggle>
              <Toggle aria-label="Strikethrough disabled" variant="button" disabled>
                <Icon name="strikethrough" />
                Strikethrough
              </Toggle>
            </Row>
            <Caption>default tint</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Row gap="var(--lq-space-12)">
              <Toggle aria-label="Bold red" variant="button" tint="red" defaultChecked>
                <Icon name="bold" />
                Bold
              </Toggle>
              <Toggle aria-label="Italic red" variant="button" tint="red">
                <Icon name="italic" />
                Italic
              </Toggle>
              <Toggle aria-label="Underline red disabled checked" variant="button" tint="red" disabled defaultChecked>
                <Icon name="underline" />
                Underline
              </Toggle>
              <Toggle aria-label="Strikethrough red disabled" variant="button" tint="red" disabled>
                <Icon name="strikethrough" />
                Strikethrough
              </Toggle>
            </Row>
            <Caption>tint: red</Caption>
          </Stack>
        </Stack>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="All 13 system tints on the checked fill — 4-per-row adaptive grid matching the iOS TintSweep layout."
      >
        <Row gap="var(--lq-space-12)" justify="center">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Toggle aria-label={`${tint} on`} tint={tint} defaultChecked />
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>
    </Stack>
  ),
}
