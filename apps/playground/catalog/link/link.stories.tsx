"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import InlineActionExample from "./inline-action"
import InlineActionExampleSource from "./inline-action.tsx?raw"

const meta = {
  id: "controls-link",
  title: "Components/Actions & menus/Link",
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
      guide="https://liquidify.dev/en/docs/building-blocks/components/link"
      prompt="Follow reading details. The browser navigates to the corresponding fragment in this preview."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const InlineAction: Story = {
  name: "Inline action",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={InlineActionExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/link"
      prompt="Activate Save to reading list. Its label changes while Read chapter stays a navigation link."
    >
      <InlineActionExample />
    </CatalogExample>
  ),
}
