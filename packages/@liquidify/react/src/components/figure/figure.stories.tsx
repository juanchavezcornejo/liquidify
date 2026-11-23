"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Figure } from "./figure"

const meta = { title: "Composed/Figure", component: Figure } satisfies Meta<typeof Figure>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Compose semantic content with native attributes and library presentation.">
      <Figure caption="A supplied diagram">
        <svg viewBox="0 0 400 100" role="img" aria-label="Blue rectangle">
          <rect width="400" height="100" fill="lightblue" />
        </svg>
      </Figure>
    </StoryBlock>
  ),
}
