"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import LargeAndFullExample from "./large-and-full"
import largeAndFullSource from "./large-and-full?raw"
import ProtectUnsavedEditsExample from "./protect-unsaved-edits"
import protectUnsavedEditsSource from "./protect-unsaved-edits?raw"

type Args = { title: string }
const guide = "https://liquidify.dev/en/docs/components/sheet"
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
      prompt="Choose Show details. Switch from portrait to landscape at 31.25rem tall or less. The sheet grows from 50% to 85% of the viewport height. Press ArrowUp on Resize details to expand it."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const LargeAndFull: Story = {
  name: "Large and full",
  render: () => (
    <CatalogExample
      source={largeAndFullSource}
      guide={guide}
      prompt="On a wide screen, open Large, close it, then open Full. Both fill the height. Large stays centered with space on either side. Full spans the screen."
    >
      <LargeAndFullExample />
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
