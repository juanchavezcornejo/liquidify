"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ControlledOpeningExample from "./controlled-opening"
import ControlledOpeningExampleSource from "./controlled-opening.tsx?raw"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"

const meta = {
  id: "presentational-contextmenu",
  title: "Components/Actions & menus/ContextMenu",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { title: "Weekend itinerary" },
  argTypes: { title: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/context-menu"
      prompt="Open Weekend itinerary with a secondary click. Choose Pin itinerary to see the confirmation."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ControlledOpening: Story = {
  name: "Controlled opening",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={ControlledOpeningExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/context-menu"
      prompt="Choose Show document actions, then Archive document. The card changes to Archived and the menu closes."
    >
      <ControlledOpeningExample />
    </CatalogExample>
  ),
}
