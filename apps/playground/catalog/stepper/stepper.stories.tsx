"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import KeyboardActionsExample from "./keyboard-actions"
import KeyboardActionsExampleSource from "./keyboard-actions.tsx?raw"

const meta = {
  id: "controls-stepper",
  title: "Components/Forms & inputs/Stepper",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { disabled: false },
  argTypes: { disabled: { control: "boolean" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/stepper"
      prompt="Add one print. The quantity increases to three and the total becomes $9.00."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const KeyboardActions: Story = {
  name: "Keyboard actions",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={KeyboardActionsExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/stepper"
      prompt="Activate Choose a larger print. The size becomes Large poster and further increases become unavailable."
    >
      <KeyboardActionsExample />
    </CatalogExample>
  ),
}
