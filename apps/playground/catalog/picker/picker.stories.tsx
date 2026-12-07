"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import DisabledChoicesExample from "./disabled-choices"
import DisabledChoicesExampleSource from "./disabled-choices.tsx?raw"

const meta = {
  id: "controls-picker",
  title: "Components/Forms & inputs/Picker",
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
      guide="https://liquidify.dev/en/docs/building-blocks/components/picker"
      prompt="Open Pickup desk and choose Bindery. The closing time changes to 4 pm."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const DisabledChoices: Story = {
  name: "Disabled choices",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={DisabledChoicesExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/picker"
      prompt="Select Express, then lock the shipment. The service stays Express while the picker is locked."
    >
      <DisabledChoicesExample />
    </CatalogExample>
  ),
}
