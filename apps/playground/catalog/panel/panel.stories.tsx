"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"
import MaterialInheritanceExample from "./materials"
import MaterialInheritanceSource from "./materials.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/panel"
const meta = {
  id: "presentational-panel",
  title: "Components/Layout & bars/Panel",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { label: "Contact sheet captions" },
  argTypes: { label: { control: "text" } },
  parameters: { controls: { disable: false, include: ["label"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Enable Capture time. The sample caption adds 07:42 beside the file name."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const MaterialInheritance: Story = {
  name: "Material inheritance",
  render: () => (
    <CatalogExample
      guide={guide}
      source={MaterialInheritanceSource}
      prompt="Choose clear. Workspace tools follows that material and Proofing tools stays frosted."
    >
      <MaterialInheritanceExample />
    </CatalogExample>
  ),
}
