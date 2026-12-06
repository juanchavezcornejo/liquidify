"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import CompactModalSidebarExample from "./compact-modal-sidebar"
import compactModalSidebarSource from "./compact-modal-sidebar?raw"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import ThreeColumnsExample from "./three-columns"
import threeColumnsSource from "./three-columns?raw"

type Args = { variant: "automatic" | "balanced" | "prominentDetail" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/navigation-split-view"
const meta = {
  title: "Components/Navigation/NavigationSplitView",
  id: "controls-navigationsplitview",
} satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { variant: "automatic" },
  argTypes: { variant: { options: ["automatic", "balanced", "prominentDetail"], control: "select" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Choose Garden path. The detail shows the route from the greenhouse to the pond."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ThreeColumns: Story = {
  name: "Three columns",
  render: () => (
    <CatalogExample
      source={threeColumnsSource}
      guide={guide}
      prompt="Choose Dune trail from Coast walks. Its route notes open in the detail column."
    >
      <ThreeColumnsExample />
    </CatalogExample>
  ),
}

export const CompactModalSidebar: Story = {
  name: "Compact modal sidebar",
  render: () => (
    <CatalogExample
      source={compactModalSidebarSource}
      guide={guide}
      prompt="At a narrow width, open Browse sections and select Tickets. The sidebar closes and ticket instructions appear."
    >
      <CompactModalSidebarExample />
    </CatalogExample>
  ),
}
