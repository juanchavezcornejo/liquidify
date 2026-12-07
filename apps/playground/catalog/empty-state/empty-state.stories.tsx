"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ClearASearchExample from "./clear-a-search"
import clearASearchSource from "./clear-a-search?raw"
import DefaultExample from "./default"
import defaultSource from "./default?raw"

type Args = { title: string }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/empty-state"
const meta = { title: "Components/Feedback & status/EmptyState", id: "presentational-emptystate" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { title: "No bookmarks yet" },
  argTypes: { title: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Change Title in Controls. The empty reading list shows your new heading above the bookmark instructions."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ClearASearch: Story = {
  name: "Clear a search",
  render: () => (
    <CatalogExample
      source={clearASearchSource}
      guide={guide}
      prompt="Choose Clear search. Both saved bookmarks appear and focus returns to the search field."
    >
      <ClearASearchExample />
    </CatalogExample>
  ),
}
