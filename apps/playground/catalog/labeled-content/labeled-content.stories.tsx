"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import InteractiveValueExample from "./automatic-backups"
import InteractiveValueSource from "./automatic-backups.tsx?raw"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/labeled-content"
const meta = {
  id: "presentational-labeledcontent",
  title: "Components/Content & data/LabeledContent",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { value: "2.4.0" },
  argTypes: { value: { control: "text" } },
  parameters: { controls: { disable: false, include: ["value"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Change value to 2.5.0 in Controls. The new version appears opposite its label."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const InteractiveValue: Story = {
  name: "Interactive value",
  render: () => (
    <CatalogExample
      guide={guide}
      source={InteractiveValueSource}
      prompt="Toggle Automatic backups. The switch changes state beside its persistent label."
    >
      <InteractiveValueExample />
    </CatalogExample>
  ),
}
