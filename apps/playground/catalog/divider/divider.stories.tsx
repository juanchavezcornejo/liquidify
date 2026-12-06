"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./stops"
import DefaultSource from "./stops.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/divider"
const meta = {
  id: "presentational-divider",
  title: "Components/Layout & bars/Divider",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { orientation: "horizontal" },
  argTypes: { orientation: { control: "select", options: ["horizontal", "vertical"] } },
  parameters: { controls: { disable: false, include: ["orientation"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose vertical in Controls. The two stops sit side by side with the separator between them."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}
