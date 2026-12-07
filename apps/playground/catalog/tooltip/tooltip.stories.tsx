"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import ExplainAFieldExample from "./explain-a-field"
import explainAFieldSource from "./explain-a-field?raw"

type Args = { placement: "bottom" | "top" | "left" | "right" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/tooltip"
const meta = { title: "Components/Overlays/Tooltip", id: "presentational-tooltip" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { placement: "bottom" },
  argTypes: { placement: { options: ["bottom", "top", "left", "right"], control: "select" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Focus Duplicate to read its tooltip, then activate it. The report count increases."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ExplainAField: Story = {
  name: "Explain a field",
  render: () => (
    <CatalogExample
      source={explainAFieldSource}
      guide={guide}
      prompt="Choose Explain project key. Focus moves to the field and the tooltip explains where its value appears."
    >
      <ExplainAFieldExample />
    </CatalogExample>
  ),
}
