"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"
import LineBreaksExample from "./line-breaks"
import LineBreaksSource from "./line-breaks.tsx?raw"

import ComposedTypographyExample from "./responsive-type"
import ComposedTypographySource from "./responsive-type.tsx?raw"

import SemanticHeadingExample from "./section-title"
import SemanticHeadingSource from "./section-title.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/text"
const meta = {
  id: "presentational-text",
  title: "Components/Content & data/Text",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { variant: "body" },
  argTypes: { variant: { control: "select", options: ["body", "callout", "headline"] } },
  parameters: { controls: { disable: false, include: ["variant"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose headline in Controls. The collection instructions change emphasis while the footnote keeps its style."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const LineBreaks: Story = {
  name: "Balanced wrapping",
  render: () => (
    <CatalogExample
      guide={guide}
      source={LineBreaksSource}
      prompt="Compare the two narrow columns. Balanced wrapping distributes the title across lines."
    >
      <LineBreaksExample />
    </CatalogExample>
  ),
}

export const ComposedTypography: Story = {
  name: "Responsive typography",
  render: () => (
    <CatalogExample
      guide={guide}
      source={ComposedTypographySource}
      prompt="Narrow the preview. The title adapts while the inline command keeps the size of the surrounding sentence."
    >
      <ComposedTypographyExample />
    </CatalogExample>
  ),
}

export const SemanticHeading: Story = {
  name: "Semantic heading",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SemanticHeadingSource}
      prompt="Navigate by headings. Arrival details follows the story title as a level-two heading."
    >
      <SemanticHeadingExample />
    </CatalogExample>
  ),
}
