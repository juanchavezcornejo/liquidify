"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import GaugeStylesExample from "./gauge-styles"
import gaugeStylesSource from "./gauge-styles?raw"

type Args = { variant: "linearCapacity" | "accessoryCircularCapacity" | "accessoryLinear" | "accessoryCircular" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/gauge"
const meta = { title: "Components/Feedback & status/Gauge", id: "presentational-gauge" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { variant: "linearCapacity" },
  argTypes: {
    variant: {
      options: ["linearCapacity", "accessoryCircularCapacity", "accessoryLinear", "accessoryCircular"],
      control: "select",
    },
  },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Adjust Simulated battery level. Its percentage and the battery gauge change together."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const GaugeStyles: Story = {
  name: "Gauge styles",
  render: () => (
    <CatalogExample
      source={gaugeStylesSource}
      guide={guide}
      prompt="Compare how storage, battery, temperature, and fan speed display their units on linear and circular scales."
    >
      <GaugeStylesExample />
    </CatalogExample>
  ),
}
