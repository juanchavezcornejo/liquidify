"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { CodeBlock } from "./code-block"

const meta = {
  title: "Composed/CodeBlock",
  args: { source: "const answer = 42;" },
  component: CodeBlock,
} satisfies Meta<typeof CodeBlock>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Compose semantic content with native attributes and library presentation.">
      <CodeBlock source={"const answer = 42;\n"} filename="answer.ts" />
    </StoryBlock>
  ),
}
