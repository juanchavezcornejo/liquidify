import type { Meta, StoryObj } from "@storybook/react"
import { Caption, Row, SectionCard, Stack, StorySection } from "../../story-kit"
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
      <SectionCard>
        <StorySection title="States & Content">
          {/* Mirrors the iOS sim "States" section: enabled mid-value, disabled,
              at-min (decrement dims), at-max (increment dims). Each row carries a
              caption matching the reference label content. */}
          <Stack gap="var(--lq-space-12)">
            <Row gap="var(--lq-space-12)">
              <Caption>Enabled</Caption>
              <Stepper aria-label="Quantity" min={0} max={10} defaultValue={5} />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>Disabled</Caption>
              <Stepper aria-label="Disabled" min={0} max={10} defaultValue={5} disabled />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>At min (− dims)</Caption>
              <Stepper aria-label="At min" min={0} max={10} defaultValue={0} />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>At max (+ dims)</Caption>
              <Stepper aria-label="At max" min={0} max={10} defaultValue={10} />
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Styles">
          {/* Mirrors the iOS sim "Variants" section: value-bound (Quantity),
              bounded-range label, callback-only (Custom actions). */}
          <Stack gap="var(--lq-space-12)">
            <Row gap="var(--lq-space-12)">
              <Caption>value-bound (Quantity: 3)</Caption>
              <Stepper aria-label="Quantity" min={0} max={10} defaultValue={3} />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>bounded range 0–5</Caption>
              <Stepper aria-label="Bounded 0–5" min={0} max={5} defaultValue={2} />
            </Row>
            <Row gap="var(--lq-space-12)">
              <Caption>callback-only (Custom actions)</Caption>
              <Stepper aria-label="Custom actions" variant="callback" onIncrement={() => {}} onDecrement={() => {}} />
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
