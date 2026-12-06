"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./collection"
import DefaultSource from "./collection.tsx?raw"
import ControlledEditingExample from "./delivery"
import ControlledEditingSource from "./delivery.tsx?raw"

import DirectionalityExample from "./directions"
import DirectionalitySource from "./directions.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/disclosure-group"
const meta = {
  id: "controls-disclosuregroup",
  title: "Components/Content & data/DisclosureGroup",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { label: "Pickup instructions" },
  argTypes: { label: { control: "text" } },
  parameters: { controls: { disable: false, include: ["label"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Open Pickup instructions to find the collection counter. Activate it again to collapse the details."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ControlledEditing: Story = {
  name: "Controlled editing",
  render: () => (
    <CatalogExample
      guide={guide}
      source={ControlledEditingSource}
      prompt="Open Delivery note, enter a note, and choose Done editing. Reopen the group to see the saved text."
    >
      <ControlledEditingExample />
    </CatalogExample>
  ),
}

export const Directionality: Story = {
  name: "Nested reading directions",
  render: () => (
    <CatalogExample
      guide={guide}
      source={DirectionalitySource}
      prompt="Open \u062a\u0639\u0644\u064a\u0645\u0627\u062a \u0627\u0644\u0648\u0635\u0648\u0644, then English directions. The English disclosure opens from its own reading-start edge."
    >
      <DirectionalityExample />
    </CatalogExample>
  ),
}
