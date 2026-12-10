"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DisabledControlsExample from "./lock"
import DisabledControlsSource from "./lock.tsx?raw"
import SidebarSlotExample from "./notes"
import SidebarSlotSource from "./notes.tsx?raw"
import DefaultExample from "./proofs"
import DefaultSource from "./proofs.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/bar-layout"
const meta = {
  id: "presentational-barlayout",
  title: "Components/Layout & bars/BarLayout",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { gap: "compact" },
  argTypes: { gap: { control: "select", options: ["compact", "regular", "spacious"] } },
  parameters: { controls: { disable: false, include: ["gap"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose Next. The counter advances to 2 of 4 and Breakwater appears below the bar."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const SidebarSlot: Story = {
  name: "Sidebar slot",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SidebarSlotSource}
      prompt="Choose Notes. The bar reveals the proof note below its main row."
    >
      <SidebarSlotExample />
    </CatalogExample>
  ),
}

export const DisabledControls: Story = {
  name: "Disabled controls",
  render: () => (
    <CatalogExample
      guide={guide}
      source={DisabledControlsSource}
      prompt="Unlock editing. The title becomes editable and Save becomes available."
    >
      <DisabledControlsExample />
    </CatalogExample>
  ),
}
