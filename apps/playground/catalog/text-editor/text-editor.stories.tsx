"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import SizingModesExample from "./sizing-modes"
import SizingModesExampleSource from "./sizing-modes.tsx?raw"

const meta = {
  id: "controls-texteditor",
  title: "Components/Forms & inputs/TextEditor",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { readOnly: false },
  argTypes: { readOnly: { control: "boolean" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/text-editor"
      prompt="Edit the review notes and check the draft preview. Restore review notes returns both to the original text."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const SizingModes: Story = {
  name: "Sizing modes",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={SizingModesExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/text-editor"
      prompt="Compare the same notes in all three editors. Scroll fixed or relative to reach the final line. Content shows all eight lines."
    >
      <SizingModesExample />
    </CatalogExample>
  ),
}
