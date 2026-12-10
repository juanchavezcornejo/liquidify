"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import UndoArchiveExample from "./archive"
import UndoArchiveSource from "./archive.tsx?raw"
import DefaultExample from "./notice"
import DefaultSource from "./notice.tsx?raw"
import SeveritiesExample from "./severities"
import SeveritiesSource from "./severities.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/banner"

const meta = {
  id: "presentational-banner",
  title: "Components/Feedback & status/Banner",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { title: "Review starts Monday", status: "info" },
  argTypes: {
    title: { control: "text" },
    status: { control: "select", options: ["info", "success", "warning", "error", "neutral"] },
  },
  parameters: { controls: { disable: false, include: ["title", "status"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Change the title in Controls and select Warning. The headline, icon and accent should update."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const Severities: Story = {
  name: "Status severities",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SeveritiesSource}
      prompt="Compare the five notices. Each severity has its own icon and a headline that explains the status."
    >
      <SeveritiesExample />
    </CatalogExample>
  ),
}

export const UndoArchive: Story = {
  name: "Undo an archive",
  render: () => (
    <CatalogExample
      guide={guide}
      source={UndoArchiveSource}
      prompt="Archive the field notes, then choose Undo archive. The notes return to Current files and focus returns to Archive field notes."
    >
      <UndoArchiveExample />
    </CatalogExample>
  ),
}
