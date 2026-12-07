"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import KeepAnActionSheetOpenExample from "./keep-an-action-sheet-open"
import keepAnActionSheetOpenSource from "./keep-an-action-sheet-open?raw"

type Args = { titleVisibility: "visible" | "hidden" | "automatic" }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/action-sheet"
const meta = { title: "Components/Overlays/ActionSheet", id: "presentational-actionsheet" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { titleVisibility: "visible" },
  argTypes: { titleVisibility: { options: ["visible", "hidden", "automatic"], control: "select" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Open Finish recording and choose Save recording. The status confirms take 1 was saved and take 2 is ready."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const KeepAnActionSheetOpen: Story = {
  name: "Keep an action sheet open",
  render: () => (
    <CatalogExample
      source={keepAnActionSheetOpenSource}
      guide={guide}
      prompt="Open Print proof and add one copy. The sheet stays open. Queue 2 copies to update the queue."
    >
      <KeepAnActionSheetOpenExample />
    </CatalogExample>
  ),
}
