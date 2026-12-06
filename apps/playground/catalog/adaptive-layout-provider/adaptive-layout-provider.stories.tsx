"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./reading-desk"
import DefaultSource from "./reading-desk.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/adaptive-layout-provider"
const meta = {
  id: "layout-adaptivelayoutprovider",
  title: "Components/Layout & bars/AdaptiveLayoutProvider",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { deskWidth: "full" },
  argTypes: { deskWidth: { control: "select", options: ["full", "compact"] } },
  parameters: { controls: { disable: false, include: ["deskWidth"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose compact in Controls. Reading notes move below the excerpt and the layout readout shows Stacked."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}
