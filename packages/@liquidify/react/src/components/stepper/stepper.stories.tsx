import type { Meta, StoryObj } from "@storybook/react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Stepper } from "./stepper"

const meta = {
  title: "Controls/Stepper",
  component: Stepper,
  args: { "aria-label": "Quantity" },
  argTypes: {
    value: { control: "number" },
    defaultValue: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
    variant: { control: "select", options: ["value", "callback"] },
  },
} satisfies Meta<typeof Stepper>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Steppers 1:1 with the engine;
    // layout and prose come only from the sanctioned story-kit primitives
    // (ADR-0020).
    <Stack>
      <StoryBlock
        title="States & Content"
        details="Four interaction states — enabled, disabled, at-min (decrement dims), and at-max (increment dims)."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper aria-label="Quantity" min={0} max={10} defaultValue={5} />
            <Caption>enabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper aria-label="Disabled" min={0} max={10} defaultValue={5} disabled />
            <Caption>disabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper aria-label="At min" min={0} max={10} defaultValue={0} />
            <Caption>at-min</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper aria-label="At max" min={0} max={10} defaultValue={10} />
            <Caption>at-max</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Styles"
        details="Three variants — value-bound (tracks a numeric value), bounded range (explicit min/max), and callback-only (no internal state)."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper aria-label="Quantity" min={0} max={10} defaultValue={3} />
            <Caption>value-bound</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper aria-label="Bounded 0–5" min={0} max={5} defaultValue={2} />
            <Caption>0–5 range</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper aria-label="Custom actions" variant="callback" onIncrement={() => {}} onDecrement={() => {}} />
            <Caption>callback</Caption>
          </Stack>
        </Row>
      </StoryBlock>
    </Stack>
  ),
}
