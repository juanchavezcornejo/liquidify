"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"
import GroupedPreferencesExample from "./delivery-updates"
import GroupedPreferencesSource from "./delivery-updates.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/group-box"
const meta = {
  id: "presentational-groupbox",
  title: "Components/Layout & bars/GroupBox",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { label: "Backup schedule" },
  argTypes: { label: { control: "text" } },
  parameters: { controls: { disable: false, include: ["label"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Change label in Controls. The group title changes above the two schedule rows."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const GroupedPreferences: Story = {
  name: "Grouped preferences",
  render: () => (
    <CatalogExample
      guide={guide}
      source={GroupedPreferencesSource}
      prompt="Select By text message. Both delivery methods remain selected inside Delivery updates."
    >
      <GroupedPreferencesExample />
    </CatalogExample>
  ),
}
