"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import FromUnknownToMeasuredExample from "./from-unknown-to-measured"
import fromUnknownToMeasuredSource from "./from-unknown-to-measured?raw"
import IndeterminateSearchExample from "./indeterminate-search"
import indeterminateSearchSource from "./indeterminate-search?raw"

type Args = { variant: "linear" | "circular" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/progress-indicator"
const meta = {
  title: "Components/Feedback & status/ProgressIndicator",
  id: "controls-progressindicator",
} satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { variant: "linear" },
  argTypes: { variant: { options: ["linear", "circular"], control: "select" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Choose Send next 3 MB three times. The indicator gives way to the upload confirmation."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const IndeterminateSearch: Story = {
  name: "Indeterminate search",
  render: () => (
    <CatalogExample
      source={indeterminateSearchSource}
      guide={guide}
      prompt="Choose Simulate device response. The spinner gives way to Studio microphone found."
    >
      <IndeterminateSearchExample />
    </CatalogExample>
  ),
}

export const FromUnknownToMeasured: Story = {
  name: "From unknown to measured",
  render: () => (
    <CatalogExample
      source={fromUnknownToMeasuredSource}
      guide={guide}
      prompt="Choose Read track list and then Import next track. The rail changes from ongoing activity to one of three tracks."
    >
      <FromUnknownToMeasuredExample />
    </CatalogExample>
  ),
}
