"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import LocalizedPathExample from "./localized-path"
import LocalizedPathSource from "./localized-path.tsx?raw"
import DefaultExample from "./port"
import DefaultSource from "./port.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/code"
const meta = {
  id: "composed-code",
  title: "Components/Content & data/Code",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { setting: "config.port" },
  argTypes: { setting: { control: "text" } },
  parameters: { controls: { disable: false, include: ["setting"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Change setting to server.port in Controls. The inline code changes within the sentence."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const LocalizedPath: Story = {
  name: "Localized paths",
  render: () => (
    <CatalogExample
      guide={guide}
      source={LocalizedPathSource}
      prompt="Choose العربية. The instruction changes direction and the path keeps its left-to-right order."
    >
      <LocalizedPathExample />
    </CatalogExample>
  ),
}
