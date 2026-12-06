"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ControlledOpeningExample from "./controlled-opening"
import ControlledOpeningExampleSource from "./controlled-opening.tsx?raw"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import RecursiveExample from "./recursive"
import RecursiveExampleSource from "./recursive.tsx?raw"

const meta = {
  id: "controls-menu",
  title: "Components/Actions & menus/Menu",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { label: "Project actions" },
  argTypes: { label: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/menu"
      prompt="Open Project actions and choose Duplicate project. The count increases by one."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const Recursive: Story = {
  name: "Grouped commands and submenus",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={RecursiveExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/menu"
      prompt="Open Project actions, then Export. Choose Export PDF and check the result."
    >
      <RecursiveExample />
    </CatalogExample>
  ),
}

export const ControlledOpening: Story = {
  name: "Controlled opening",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={ControlledOpeningExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/menu"
      prompt="Choose Show commands, then Done. The status changes from open to closed."
    >
      <ControlledOpeningExample />
    </CatalogExample>
  ),
}
