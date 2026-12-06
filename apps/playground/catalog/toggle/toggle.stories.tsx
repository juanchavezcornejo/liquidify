"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import MessagePreview from "./default"
import MessagePreviewSource from "./default.tsx?raw"
import ExportPreferences from "./form-submission"
import ExportPreferencesSource from "./form-submission.tsx?raw"
import MapLayers from "./mixed-selection"
import MapLayersSource from "./mixed-selection.tsx?raw"
import MapPreferences from "./presentations"
import MapPreferencesSource from "./presentations.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/toggle"

const meta = {
  id: "controls-toggle",
  title: "Components/Forms & inputs/Toggle",
  component: MessagePreview,
} satisfies Meta<typeof MessagePreview>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { size: "regular", disabled: false, tint: "green" },
  argTypes: {
    size: { control: "select", options: ["small", "regular"] },
    disabled: { control: "boolean" },
    tint: { control: "select", options: ["green", "blue", "orange", "purple"] },
  },
  render: (args) => (
    <CatalogExample
      source={MessagePreviewSource}
      guide={guide}
      prompt="Focus Show message preview and press Space. The message disappears. Press Space again to bring it back."
    >
      <MessagePreview {...args} />
    </CatalogExample>
  ),
}

export const Presentations: Story = {
  name: "Switch, button, and checkbox",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={MapPreferencesSource}
      guide={guide}
      prompt="Activate Bold labels to change the formatting readout from Regular to Bold."
    >
      <MapPreferences />
    </CatalogExample>
  ),
}

export const MixedSelection: Story = {
  name: "Mixed selection",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={MapLayersSource}
      guide={guide}
      prompt="Select All layers to check every layer. Clear Paths and the group returns to its mixed state."
    >
      <MapLayers />
    </CatalogExample>
  ),
}

export const FormSubmission: Story = {
  name: "Form submission",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={ExportPreferencesSource}
      guide={guide}
      prompt="Clear Include notes and choose Apply. The result reads Export omits notes. Reset restores the checked setting."
    >
      <ExportPreferences />
    </CatalogExample>
  ),
}
