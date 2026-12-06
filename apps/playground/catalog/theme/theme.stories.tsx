"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import NestedAppearancesExample from "./nested-appearances"
import nestedAppearancesSource from "./nested-appearances?raw"

type Args = { type: "system" | "light" | "dark" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/theme"
const meta = { title: "Components/Appearance/Theme", id: "foundations-theme" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { type: "system" },
  argTypes: { type: { options: ["system", "light", "dark"], control: "select" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Change Type in Controls. The proof card follows the selected appearance, and its caption identifies the active setting."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const NestedAppearances: Story = {
  name: "Nested appearances",
  render: () => (
    <CatalogExample
      source={nestedAppearancesSource}
      guide={guide}
      prompt="Compare the print and screen proofs. The cover inside the light proof has its own dark appearance."
    >
      <NestedAppearancesExample />
    </CatalogExample>
  ),
}
