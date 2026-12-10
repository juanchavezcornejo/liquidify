"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DisabledControlsExample from "./disabled-controls"
import DisabledControlsSource from "./disabled-controls.tsx?raw"
import ExpandableBarRegionExample from "./expandable"
import ExpandableBarRegionSource from "./expandable.tsx?raw"
import MinimizableBarRegionExample from "./minimizable"
import MinimizableBarRegionSource from "./minimizable.tsx?raw"
import DefaultExample from "./recording"
import DefaultSource from "./recording.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/app-bar"

const meta = {
  id: "presentational-appbar",
  title: "Components/Layout & bars/AppBar",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { placement: "top", gap: "compact" },
  argTypes: {
    placement: { control: "select", options: ["top", "bottom"] },
    gap: { control: "select", options: ["compact", "regular"] },
  },
  parameters: { controls: { disable: false, include: ["placement", "gap"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose Next. The recording changes to Take 2 and Previous becomes available."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const DisabledControls: Story = {
  name: "Disabled controls",
  render: () => (
    <CatalogExample
      guide={guide}
      source={DisabledControlsSource}
      prompt="Unlock editing, change the review title, then lock editing. The title should stay visible."
    >
      <DisabledControlsExample />
    </CatalogExample>
  ),
}

export const ExpandableBarRegion: Story = {
  name: "ExpandableBarRegion",
  render: () => (
    <CatalogExample
      guide={`${guide}#api-app-bar-expandable-region`}
      source={ExpandableBarRegionSource}
      prompt="Open Show actions and choose Flag recording. The actions close and the bar reads Take 1 flagged."
    >
      <ExpandableBarRegionExample />
    </CatalogExample>
  ),
}

export const MinimizableBarRegion: Story = {
  name: "MinimizableBarRegion",
  render: () => (
    <CatalogExample
      guide={`${guide}#api-app-bar-minimizable-region`}
      source={MinimizableBarRegionSource}
      prompt="Choose Restore tools, then Apply edit. The edit count should increase."
    >
      <MinimizableBarRegionExample />
    </CatalogExample>
  ),
}
