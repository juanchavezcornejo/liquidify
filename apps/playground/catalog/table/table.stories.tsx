"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import WorldExample from "./countries"
import WorldSource from "./countries.tsx?raw"
import DisabledRowsExample from "./eligible"
import DisabledRowsSource from "./eligible.tsx?raw"
import DefaultExample from "./projects"
import DefaultSource from "./projects.tsx?raw"
import SemanticsExample from "./semantic"
import SemanticsSource from "./semantic.tsx?raw"
import SortingExample from "./sorted"
import SortingSource from "./sorted.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/table"

const meta = {
  id: "controls-table",
  title: "Components/Content & data/Table",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { variant: "inset", alternatingRowBackgrounds: true },
  argTypes: {
    variant: { control: "select", options: ["automatic", "inset", "bordered"] },
    alternatingRowBackgrounds: { control: "boolean" },
  },
  parameters: { controls: { disable: false, include: ["variant", "alternatingRowBackgrounds"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Turn off alternatingRowBackgrounds in Controls. The rows keep their data and lose the alternating surface."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const Semantics: Story = {
  name: "Row and column headers",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SemanticsSource}
      prompt="Inspect the Field guide row. Its row header identifies Editorial review under Next milestone."
    >
      <SemanticsExample />
    </CatalogExample>
  ),
}

export const Interactive: Story = {
  name: "Sorting with selection",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SortingSource}
      prompt="Select Atlas, then choose Pages twice. Atlas moves to the top on the second sort and stays selected."
    >
      <SortingExample />
    </CatalogExample>
  ),
}

export const DisabledRows: Story = {
  name: "Selection eligibility",
  render: () => (
    <CatalogExample
      guide={guide}
      source={DisabledRowsSource}
      prompt="Choose Select all approved projects. Only Field guide is selected and the count changes to 1."
    >
      <DisabledRowsExample />
    </CatalogExample>
  ),
}

export const World: Story = {
  name: "Country directory",
  render: () => (
    <CatalogExample
      guide={guide}
      source={WorldSource}
      prompt="Choose Population twice, then remove the first country. The new first row should become the largest remaining country."
    >
      <WorldExample />
    </CatalogExample>
  ),
}
