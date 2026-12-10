"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import ValidateARenameExample from "./validate-a-rename"
import validateARenameSource from "./validate-a-rename?raw"

type Args = { message: string }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/alert"
const meta = { title: "Components/Overlays/Alert", id: "presentational-alert" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { message: "The recording has no saved copy." },
  argTypes: { message: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Open Discard take. Choose Keep take to preserve the recording, then reopen and confirm Discard take to clear it."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ValidateARename: Story = {
  name: "Validate a rename",
  render: () => (
    <CatalogExample
      source={validateARenameSource}
      guide={guide}
      prompt="Open Rename collection, clear the name, and choose Rename. Enter a new name to clear the error and save."
    >
      <ValidateARenameExample />
    </CatalogExample>
  ),
}
