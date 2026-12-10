"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import NativeFormExample from "./native-form"
import NativeFormExampleSource from "./native-form.tsx?raw"

const meta = {
  id: "controls-colorpicker",
  title: "Components/Forms & inputs/ColorPicker",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { label: "Overlay ink" },
  argTypes: { label: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/color-picker"
      prompt="Choose Use opaque blue and compare the ink on both papers. Use translucent blue restores the see-through swatches."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const NativeForm: Story = {
  name: "Native form",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={NativeFormExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/color-picker"
      prompt="Choose a folder color and save it. The submitted color appears below the actions."
    >
      <NativeFormExample />
    </CatalogExample>
  ),
}
