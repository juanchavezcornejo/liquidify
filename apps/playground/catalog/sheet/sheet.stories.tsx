"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import ProtectUnsavedEditsExample from "./protect-unsaved-edits"
import protectUnsavedEditsSource from "./protect-unsaved-edits?raw"

type Args = { title: string }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/sheet"
const meta = { title: "Components/Overlays/Sheet", id: "presentational-sheet" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { title: "Item details" },
  argTypes: { title: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Choose Show details. Focus Resize details and press ArrowUp to expand the sheet, then choose Close."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ProtectUnsavedEdits: Story = {
  name: "Protect unsaved edits",
  render: () => (
    <CatalogExample
      source={protectUnsavedEditsSource}
      guide={guide}
      prompt="Edit the pickup note and press Escape. The dirty sheet stays open until you save or cancel."
    >
      <ProtectUnsavedEditsExample />
    </CatalogExample>
  ),
}
