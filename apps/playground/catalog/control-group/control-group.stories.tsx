"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import GroupLockingExample from "./group-locking"
import GroupLockingExampleSource from "./group-locking.tsx?raw"
import NarrowPlacementExample from "./narrow-placement"
import NarrowPlacementExampleSource from "./narrow-placement.tsx?raw"

const meta = {
  id: "controls-controlgroup",
  title: "Components/Actions & menus/ControlGroup",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { prominent: false },
  argTypes: { prominent: { control: "boolean" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/control-group"
      prompt="Choose Next. The readout changes to River walk and Next becomes unavailable."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const NarrowPlacement: Story = {
  name: "Narrow placement",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={NarrowPlacementExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/control-group"
      prompt="Choose Zoom in and Turn right. Check the zoom and rotation values, then narrow the preview to see the groups wrap."
    >
      <NarrowPlacementExample />
    </CatalogExample>
  ),
}

export const GroupLocking: Story = {
  name: "Group locking",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={GroupLockingExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/control-group"
      prompt="Choose Lock layer. Both ordering actions become unavailable until you unlock the layer."
    >
      <GroupLockingExample />
    </CatalogExample>
  ),
}
