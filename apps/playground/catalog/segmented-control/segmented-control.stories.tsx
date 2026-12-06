"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import FormResetExample from "./form-reset"
import FormResetExampleSource from "./form-reset.tsx?raw"

const meta = {
  id: "controls-segmentedcontrol",
  title: "Components/Forms & inputs/SegmentedControl",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { disabled: false },
  argTypes: { disabled: { control: "boolean" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/segmented-control"
      prompt="Select Resolved. The queue shows the resolved page-numbering review."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const FormReset: Story = {
  name: "Form reset",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={FormResetExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/segmented-control"
      prompt="Select Hourly, then Restore weekly digest. Weekly becomes selected again and Daily stays unavailable."
    >
      <FormResetExample />
    </CatalogExample>
  ),
}
