"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"
import RichCaptionExample from "./rich-caption"
import RichCaptionSource from "./rich-caption.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/figure"
const meta = {
  id: "composed-figure",
  title: "Components/Content & data/Figure",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { caption: "The section list stays in view while you read." },
  argTypes: { caption: { control: "text" } },
  parameters: { controls: { disable: false, include: ["caption"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Edit caption in Controls. The text below the diagram changes."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const CaptionContracts: Story = {
  name: "Linked caption",
  render: () => (
    <CatalogExample
      guide={guide}
      source={RichCaptionSource}
      prompt="Follow Read the layout description. Focus moves to the description below the figure."
    >
      <RichCaptionExample />
    </CatalogExample>
  ),
}
