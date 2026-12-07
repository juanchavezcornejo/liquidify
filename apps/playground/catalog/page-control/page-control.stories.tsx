"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import RightToLeftPagesExample from "./right-to-left-pages"
import rightToLeftPagesSource from "./right-to-left-pages?raw"
import WindowedIndicatorsExample from "./windowed-indicators"
import windowedIndicatorsSource from "./windowed-indicators?raw"

type Args = { size: "regular" | "large" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/page-control"
const meta = { title: "Components/Navigation/PageControl", id: "controls-pagecontrol" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { size: "regular" },
  argTypes: { size: { options: ["regular", "large"], control: "select" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Choose the Market square stop. Its walking directions appear above the selected dot."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const Windowed: Story = {
  name: "Windowed indicators",
  render: () => (
    <CatalogExample
      source={windowedIndicatorsSource}
      guide={guide}
      prompt="Narrow the indicator row, focus the selected exposure, and press End. The contact sheet shows exposure 24."
    >
      <WindowedIndicatorsExample />
    </CatalogExample>
  ),
}

export const RightToLeftPages: Story = {
  name: "Right-to-left pages",
  render: () => (
    <CatalogExample
      source={rightToLeftPagesSource}
      guide={guide}
      prompt="Select البرج. The Arabic panel shows the chapter you chose."
    >
      <RightToLeftPagesExample />
    </CatalogExample>
  ),
}
