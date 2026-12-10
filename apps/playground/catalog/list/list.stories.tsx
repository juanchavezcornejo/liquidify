"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ControlledSelectionExample from "./controlled"
import ControlledSelectionSource from "./controlled.tsx?raw"
import NavigationLinksExample from "./links"
import NavigationLinksSource from "./links.tsx?raw"
import DefaultExample from "./uncontrolled"
import DefaultSource from "./uncontrolled.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/list"
const meta = {
  id: "controls-list",
  title: "Components/Content & data/List",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { header: "Email summaries" },
  argTypes: { header: { control: "text" } },
  parameters: { controls: { disable: false, include: ["header"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose Daily. The selection moves from Weekly and the last change reads daily."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ControlledSelection: Story = {
  name: "Controlled selection",
  render: () => (
    <CatalogExample
      guide={guide}
      source={ControlledSelectionSource}
      prompt="Choose Dark, then Clear selection. The readout returns to none and no row stays selected."
    >
      <ControlledSelectionExample />
    </CatalogExample>
  ),
}

export const NavigationLinks: Story = {
  name: "Navigation links",
  render: () => (
    <CatalogExample
      guide={guide}
      source={NavigationLinksSource}
      prompt="Follow Release notes. Focus moves to the release summary below the list."
    >
      <NavigationLinksExample />
    </CatalogExample>
  ),
}
