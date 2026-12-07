"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./include-list"
import DefaultSource from "./include-list.tsx?raw"
import ResponsiveExample from "./long-lines"
import ResponsiveSource from "./long-lines.tsx?raw"
import SyntaxHighlightingExample from "./shell-tokens"
import SyntaxHighlightingSource from "./shell-tokens.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/code-block"
const meta = {
  id: "composed-codeblock",
  title: "Components/Content & data/CodeBlock",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { filename: "guides.json" },
  argTypes: { filename: { control: "text" } },
  parameters: { controls: { disable: false, include: ["filename"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose Copy configuration. The copy action confirms the JSON is on your clipboard."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const SyntaxHighlighting: Story = {
  name: "Syntax highlighting",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SyntaxHighlightingSource}
      prompt="Toggle Syntax highlighting. The command stays the same as its token colors change."
    >
      <SyntaxHighlightingExample />
    </CatalogExample>
  ),
}

export const Responsive: Story = {
  name: "Long lines and copy feedback",
  render: () => (
    <CatalogExample
      guide={guide}
      source={ResponsiveSource}
      prompt="Narrow the preview and copy the command. The command scrolls within the block and the copy action confirms it is on your clipboard."
    >
      <ResponsiveExample />
    </CatalogExample>
  ),
}
