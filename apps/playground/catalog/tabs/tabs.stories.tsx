"use client"

import type { TabsProps } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ControlledSelectionExample from "./controlled-selection"
import controlledSelectionSource from "./controlled-selection?raw"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import DisabledTabsExample from "./disabled-tabs"
import disabledTabsSource from "./disabled-tabs?raw"
import NavigationLinksExample from "./navigation-links"
import navigationLinksSource from "./navigation-links?raw"
import PanelPlacementExample from "./panel-placement"
import panelPlacementSource from "./panel-placement?raw"
import WithBadgesExample from "./with-badges"
import withBadgesSource from "./with-badges?raw"

type Args = Pick<TabsProps, "tint" | "disabled" | "contentPlacement">
const guide = "https://liquidify.dev/en/docs/building-blocks/components/tabs"

const meta = { id: "controls-tabs", title: "Components/Navigation/Tabs" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { tint: "blue", disabled: false },
  argTypes: {
    tint: { control: "select", options: ["blue", "green", "orange", "purple", "red"] },
    disabled: { control: "boolean" },
  },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Select Security. The panel shows that two devices are signed in."
    >
      <DefaultExample tint={args.tint} disabled={args.disabled} />
    </CatalogExample>
  ),
}

export const WithBadges: Story = {
  name: "With badges",
  render: () => (
    <CatalogExample
      source={withBadgesSource}
      guide={guide}
      prompt="Select Sent. The Inbox badge still shows eight messages."
    >
      <WithBadgesExample />
    </CatalogExample>
  ),
}

export const DisabledTabs: Story = {
  name: "Disabled tabs",
  render: () => (
    <CatalogExample
      source={disabledTabsSource}
      guide={guide}
      prompt="Focus Overview and press Right Arrow in LTR. Files opens and Billing is skipped."
    >
      <DisabledTabsExample />
    </CatalogExample>
  ),
}

export const PanelPlacement: Story = {
  name: "Panel placement",
  args: { contentPlacement: "top" },
  argTypes: { contentPlacement: { control: "inline-radio", options: ["top", "bottom"] } },
  render: (args) => (
    <CatalogExample
      source={panelPlacementSource}
      guide={guide}
      prompt="Set contentPlacement to bottom in Controls. The departure details move below the tabs."
    >
      <PanelPlacementExample contentPlacement={args.contentPlacement} />
    </CatalogExample>
  ),
}

export const ControlledSelection: Story = {
  name: "Controlled selection",
  render: () => (
    <CatalogExample
      source={controlledSelectionSource}
      guide={guide}
      prompt="Select Billing. The invoice panel opens and the selected-section readout changes to Billing."
    >
      <ControlledSelectionExample />
    </CatalogExample>
  ),
}

export const NavigationLinks: Story = {
  name: "Navigation links",
  render: () => (
    <CatalogExample
      source={navigationLinksSource}
      guide={guide}
      prompt="Follow Hours. The gallery hours appear and Hours becomes the current link."
    >
      <NavigationLinksExample />
    </CatalogExample>
  ),
}
