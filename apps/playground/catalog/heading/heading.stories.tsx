"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"
import DocumentOutlineExample from "./field-guide"
import DocumentOutlineSource from "./field-guide.tsx?raw"

import VariantsExample from "./variants"
import VariantsSource from "./variants.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/heading"
const meta = {
  id: "composed-heading",
  title: "Components/Content & data/Heading",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { title: "Meeting point" },
  argTypes: { title: { control: "text" } },
  parameters: { controls: { disable: false, include: ["title"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Change title in Controls. The section heading updates above the meeting instructions."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const DocumentOutline: Story = {
  name: "Document outline",
  render: () => (
    <CatalogExample
      guide={guide}
      source={DocumentOutlineSource}
      prompt="Navigate by headings. Field guide contains Wetlands and Coast, with Reed beds nested under Wetlands."
    >
      <DocumentOutlineExample />
    </CatalogExample>
  ),
}

export const Variants: Story = {
  name: "Heading styles",
  render: () => (
    <CatalogExample
      guide={guide}
      source={VariantsSource}
      prompt="Compare the five styles. Each has the same level in the heading outline."
    >
      <VariantsExample />
    </CatalogExample>
  ),
}
