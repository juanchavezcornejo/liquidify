"use client"

import type { SidebarProps } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ControlledExample from "./controlled"
import controlledSource from "./controlled?raw"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import RtlAndLongLabelsExample from "./rtl-and-long-labels"
import rtlAndLongLabelsSource from "./rtl-and-long-labels?raw"
import SidebarFooterExample from "./sidebar-footer"
import sidebarFooterSource from "./sidebar-footer?raw"
import SidebarGroupExample from "./sidebar-group"
import sidebarGroupSource from "./sidebar-group?raw"
import SidebarHeaderExample from "./sidebar-header"
import sidebarHeaderSource from "./sidebar-header?raw"
import SidebarItemExample from "./sidebar-item"
import sidebarItemSource from "./sidebar-item?raw"
import SidebarSectionExample from "./sidebar-section"
import sidebarSectionSource from "./sidebar-section?raw"

type Args = Pick<SidebarProps, "tint">
const guide = "https://liquidify.dev/en/docs/building-blocks/components/sidebar"

const meta = { id: "controls-sidebar", title: "Components/Navigation/Sidebar" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { tint: "blue" },
  argTypes: { tint: { control: "select", options: ["blue", "green", "orange", "purple", "red"] } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Select Favorites. Only Tide tables appears in the list of favorite books."
    >
      <DefaultExample tint={args.tint} />
    </CatalogExample>
  ),
}

export const Controlled: Story = {
  name: "Controlled selection",
  render: () => (
    <CatalogExample
      source={controlledSource}
      guide={guide}
      prompt="Select Saved documents and then Clear selection. The selected-value readout changes to None."
    >
      <ControlledExample />
    </CatalogExample>
  ),
}

export const RtlAndLongLabels: Story = {
  name: "RTL and long labels",
  render: () => (
    <CatalogExample
      source={rtlAndLongLabelsSource}
      guide={guide}
      prompt="Use a narrow viewport. Expand دليل الزوار and follow the wrapped label from the right edge."
    >
      <RtlAndLongLabelsExample />
    </CatalogExample>
  ),
}

export const SidebarHeader: Story = {
  name: "SidebarHeader",
  render: () => (
    <CatalogExample
      source={sidebarHeaderSource}
      guide={`${guide}#api-sidebar-header`}
      prompt="Type Atlas in Find a journal. Only Atlas remains in the Journals section."
    >
      <SidebarHeaderExample />
    </CatalogExample>
  ),
}

export const SidebarFooter: Story = {
  name: "SidebarFooter",
  render: () => (
    <CatalogExample
      source={sidebarFooterSource}
      guide={`${guide}#api-sidebar-footer`}
      prompt="Turn on Offline only in the footer. Online catalog disappears and Local atlas stays available."
    >
      <SidebarFooterExample />
    </CatalogExample>
  ),
}

export const SidebarGroup: Story = {
  name: "SidebarGroup",
  render: () => (
    <CatalogExample
      source={sidebarGroupSource}
      guide={`${guide}#api-sidebar-group`}
      prompt="Expand Archive. Last year appears while Inbox remains selected."
    >
      <SidebarGroupExample />
    </CatalogExample>
  ),
}

export const SidebarSection: Story = {
  name: "SidebarSection",
  render: () => (
    <CatalogExample
      source={sidebarSectionSource}
      guide={`${guide}#api-sidebar-section`}
      prompt="Select Members in Team. Selection moves from Notes to Members and both sections stay open."
    >
      <SidebarSectionExample />
    </CatalogExample>
  ),
}

export const SidebarItem: Story = {
  name: "SidebarItem",
  render: () => (
    <CatalogExample
      source={sidebarItemSource}
      guide={`${guide}#api-sidebar-item`}
      prompt="From Saved guides, press Tab. Private drafts is skipped and the Sidebar guide link opens in a new tab when activated."
    >
      <SidebarItemExample />
    </CatalogExample>
  ),
}
