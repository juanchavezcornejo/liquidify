"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ControlledPathExample from "./controlled-path"
import controlledPathSource from "./controlled-path?raw"
import DefaultExample from "./default"
import defaultSource from "./default?raw"

type Args = { backLabel: string }
const guide = "https://liquidify.dev/en/docs/building-blocks/components/navigation-stack"
const meta = { title: "Components/Navigation/NavigationStack", id: "controls-navigationstack" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { backLabel: "Back" },
  argTypes: { backLabel: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Open chapter and then open notes. Return to library takes you back to the first screen."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const ControlledPath: Story = {
  name: "Controlled path",
  render: () => (
    <CatalogExample
      source={controlledPathSource}
      guide={guide}
      prompt="Select Return to library. The committed path changes to Empty. Restore saved path to reopen Notes."
    >
      <ControlledPathExample />
    </CatalogExample>
  ),
}
