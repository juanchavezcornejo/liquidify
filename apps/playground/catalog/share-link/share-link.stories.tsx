"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ClipboardFallbackExample from "./clipboard-fallback"
import ClipboardFallbackExampleSource from "./clipboard-fallback.tsx?raw"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"

const meta = {
  id: "controls-sharelink",
  title: "Components/Actions & menus/ShareLink",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { label: "Share guide" },
  argTypes: { label: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/share-link"
      prompt="Choose Share guide. A supported browser opens its share sheet. Otherwise, the address appears below."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ClipboardFallback: Story = {
  name: "Clipboard fallback",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={ClipboardFallbackExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/share-link"
      prompt="Share the directions. If system sharing is unavailable, choose Copy directions and check the confirmation."
    >
      <ClipboardFallbackExample />
    </CatalogExample>
  ),
}
