"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"
import FieldLabelExample from "./field-label"
import FieldLabelSource from "./field-label.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/label"
const meta = {
  id: "presentational-label",
  title: "Components/Content & data/Label",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { title: "Favorites" },
  argTypes: { title: { control: "text" } },
  parameters: { controls: { disable: false, include: ["title"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Edit title in Controls. The bookmark stays beside the updated collection name."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const FieldLabel: Story = {
  name: "Naming a field",
  render: () => (
    <CatalogExample
      guide={guide}
      source={FieldLabelSource}
      prompt="Navigate to the Collection name field. Its accessible name comes from the visible Label."
    >
      <FieldLabelExample />
    </CatalogExample>
  ),
}
