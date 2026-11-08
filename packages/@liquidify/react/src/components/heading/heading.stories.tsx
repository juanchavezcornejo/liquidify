"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Heading } from "./heading"

const meta = { title: "Composed/Heading", component: Heading } satisfies Meta<typeof Heading>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Compose semantic content with native attributes and library presentation.">
      <Heading as="h3" variant="title">
        Semantic heading
      </Heading>
    </StoryBlock>
  ),
}

export const Variants: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Styles" details="One semantic heading level with Text-owned responsive recipes.">
      {(["title", "section", "subsection", "hero", "display"] as const).map((variant) => (
        <Heading key={variant} as="h2" variant={variant}>
          {variant}
        </Heading>
      ))}
    </StoryBlock>
  ),
}
