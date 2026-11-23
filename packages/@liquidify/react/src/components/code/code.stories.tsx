"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Code } from "./code"

const meta = { title: "Composed/Code", component: Code } satisfies Meta<typeof Code>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Compose semantic content with native attributes and library presentation.">
      <Code>const answer = 42</Code>
    </StoryBlock>
  ),
}
