"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import EditADraftExample from "./edit-a-draft"
import editADraftSource from "./edit-a-draft?raw"

type Args = { align: "start" | "center" | "end" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/popover"
const meta = { title: "Components/Overlays/Popover", id: "presentational-popover" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { align: "start" },
  argTypes: { align: { options: ["start", "center", "end"], control: "select" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Open Show details. Read the duration, then press Escape to dismiss the popover."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const EditableDraft: Story = {
  name: "Edit a draft",
  render: () => (
    <CatalogExample
      source={editADraftSource}
      guide={guide}
      prompt="Open Edit title, enter a new recording title, and save. The updated track title appears beside the trigger."
    >
      <EditADraftExample />
    </CatalogExample>
  ),
}
