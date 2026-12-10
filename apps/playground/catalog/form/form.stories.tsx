"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"
import SectionExample from "./section"
import SectionExampleSource from "./section.tsx?raw"

const meta = {
  id: "presentational-form",
  title: "Components/Forms & inputs/Form",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { title: "Email digest" },
  argTypes: { title: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/form"
      prompt="Turn on Send digest. A Frequency row appears below the switch."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const Section: Story = {
  name: "Section",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={SectionExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/section"
      prompt="Find the Profile section. Name and Role share its card, with a visibility note underneath."
    >
      <SectionExample />
    </CatalogExample>
  ),
}
