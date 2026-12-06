"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import AppearancesExample from "./appearances"
import AppearancesSource from "./appearances.tsx?raw"
import ControlledValueExample from "./controlled-name"
import ControlledValueSource from "./controlled-name.tsx?raw"
import DefaultExample from "./display-name"
import DefaultSource from "./display-name.tsx?raw"
import MultilineExample from "./multiline"
import MultilineSource from "./multiline.tsx?raw"
import SubmitSearchExample from "./search"
import SubmitSearchSource from "./search.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/text-field"

const meta = {
  id: "controls-textfield",
  title: "Components/Forms & inputs/TextField",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { variant: "rounded", readOnly: false },
  argTypes: {
    variant: { control: "select", options: ["automatic", "plain", "rounded", "prominent"] },
    readOnly: { control: "boolean" },
  },
  parameters: { controls: { disable: false, include: ["variant", "readOnly"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Edit the display name, then turn on readOnly in Controls and try typing again."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const Appearances: Story = {
  name: "Appearances",
  render: () => (
    <CatalogExample
      guide={guide}
      source={AppearancesSource}
      prompt="Compare the four fields, then focus each one to see its outline."
    >
      <AppearancesExample />
    </CatalogExample>
  ),
}

export const ControlledValue: Story = {
  name: "Controlled value",
  render: () => (
    <CatalogExample
      guide={guide}
      source={ControlledValueSource}
      prompt="Replace the name with Morgan. The profile preview should read Morgan."
    >
      <ControlledValueExample />
    </CatalogExample>
  ),
}

export const SubmitSearch: Story = {
  name: "Submit and clear a search",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SubmitSearchSource}
      prompt="Type Atlas and press Enter. Clear the field and check that Last search still reads Atlas."
    >
      <SubmitSearchExample />
    </CatalogExample>
  ),
}

export const Multiline: Story = {
  name: "Multiline notes",
  render: () => (
    <CatalogExample
      guide={guide}
      source={MultilineSource}
      prompt="Add three lines to the project notes and watch the field grow."
    >
      <MultilineExample />
    </CatalogExample>
  ),
}
