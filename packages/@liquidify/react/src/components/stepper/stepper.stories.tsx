"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Text } from "../text/text"
import { Stepper } from "./stepper"

const meta = {
  title: "Controls/Stepper",
  component: Stepper,
  args: { incrementLabel: "Quantity, Increment", decrementLabel: "Quantity, Decrement", "aria-label": "Quantity" },
  argTypes: {
    value: { control: "number" },
    defaultValue: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
    incrementLabel: { control: "text" },
    decrementLabel: { control: "text" },
  },
} satisfies Meta<typeof Stepper>

export default meta

type Story = StoryObj<typeof meta>

// A controlled, live example — owns its own value state so `value` +
// `onChange` drive the increment/decrement round-trip from a real gesture,
// not a fixed defaultValue snapshot.
const LiveStepper = () => {
  const [value, setValue] = useState(5)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <Stepper
        incrementLabel={"Controlled quantity, Increment"}
        decrementLabel={"Controlled quantity, Decrement"}
        aria-label="Controlled quantity"
        min={0}
        max={10}
        value={value}
        onChange={setValue}
      />
      <Caption>{value}</Caption>
    </Stack>
  )
}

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
            <Stepper
              incrementLabel={"Quantity, Increment"}
              decrementLabel={"Quantity, Decrement"}
              aria-label="Quantity"
              min={0}
              max={10}
              defaultValue={5}
            />
            <Caption>enabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper
              incrementLabel={"Disabled, Increment"}
              decrementLabel={"Disabled, Decrement"}
              aria-label="Disabled"
              min={0}
              max={10}
              defaultValue={5}
              disabled
            />
            <Caption>disabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper
              incrementLabel={"At min, Increment"}
              decrementLabel={"At min, Decrement"}
              aria-label="At min"
              min={0}
              max={10}
              defaultValue={0}
            />
            <Caption>at-min</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper
              incrementLabel={"At max, Increment"}
              decrementLabel={"At max, Decrement"}
              aria-label="At max"
              min={0}
              max={10}
              defaultValue={10}
            />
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
            <Stepper
              incrementLabel={"Quantity, Increment"}
              decrementLabel={"Quantity, Decrement"}
              aria-label="Quantity"
              min={0}
              max={10}
              defaultValue={3}
            />
            <Caption>value-bound</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper
              incrementLabel={"Bounded 0–5, Increment"}
              decrementLabel={"Bounded 0–5, Decrement"}
              aria-label="Bounded 0–5"
              min={0}
              max={5}
              defaultValue={2}
            />
            <Caption>0–5 range</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <Stepper
              incrementLabel={"Custom actions, Increment"}
              decrementLabel={"Custom actions, Decrement"}
              aria-label="Custom actions"
              onIncrement={() => {}}
              onDecrement={() => {}}
            />
            <Caption>callback</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled stepper — value + onChange round-trip through parent state; the caption mirrors the committed count."
      >
        <LiveStepper />
      </StoryBlock>
    </Stack>
  ),
}

const KeyboardCallbackStepper = () => {
  const [increments, setIncrements] = useState(0)
  const [decrements, setDecrements] = useState(0)
  return (
    <Stack>
      <Stepper
        incrementLabel={"Actions, Increment"}
        decrementLabel={"Actions, Decrement"}
        aria-label="Actions"
        onIncrement={() => setIncrements((count) => count + 1)}
        onDecrement={() => setDecrements((count) => count + 1)}
      />
      <Caption>{`increments: ${increments}; decrements: ${decrements}`}</Caption>
    </Stack>
  )
}

/** Callback mode retains native Enter/Space activation for both segments. */
export const KeyboardActions: Story = { render: () => <KeyboardCallbackStepper /> }

/** Expanded and rich labels reflow without shrinking the control's hit areas. */
export const ExpandedLabels: Story = {
  parameters: { labScrollable: true },
  render: () => (
    <Stack>
      <Stepper
        incrementLabel={"Expanded quantity, Increment"}
        decrementLabel={"Expanded quantity, Decrement"}
        aria-label="Expanded quantity"
        defaultValue={3}
      >
        This is an expanded translated label showing the number of copies to print: 3
      </Stepper>
      <Stepper
        incrementLabel={"Spanish quantity, Increment"}
        decrementLabel={"Spanish quantity, Decrement"}
        aria-label="Spanish quantity"
        defaultValue={3}
      >
        Número de copias que se van a imprimir: 3
      </Stepper>
      <Stepper
        incrementLabel={"Rich quantity, Increment"}
        decrementLabel={"Rich quantity, Decrement"}
        aria-label="Rich quantity"
        defaultValue={3}
      >
        <Text>Copies with a rich label and an unusuallylongunbrokentokenfortextenlargement: 3</Text>
      </Stepper>
      <Stepper
        incrementLabel={"Short quantity, Increment"}
        decrementLabel={"Short quantity, Decrement"}
        aria-label="Short quantity"
        defaultValue={3}
      >
        Copies: 3
      </Stepper>
    </Stack>
  ),
}

const LocalizedCallbackStepper = () => {
  const [value, setValue] = useState(3)
  return (
    <Stepper
      aria-label="Actions"
      incrementLabel="Augmenter"
      decrementLabel="Diminuer"
      onIncrement={() => setValue((current) => current + 1)}
      onDecrement={() => setValue((current) => current - 1)}
    >
      {`Actions: ${value}`}
    </Stepper>
  )
}

/** String action suffixes localize numeric and callback naming paths. */
export const LocalizedLabels: Story = {
  render: () => (
    <Stack>
      <Stepper aria-label="Quantité" defaultValue={3} incrementLabel="Augmenter" decrementLabel="Diminuer" />
      <span id="stepper-arabic-label" dir="rtl">
        عدد النسخ
      </span>
      <Stepper aria-labelledby="stepper-arabic-label" defaultValue={3} incrementLabel="زيادة" decrementLabel="تقليل" />
      <LocalizedCallbackStepper />
    </Stack>
  ),
}
