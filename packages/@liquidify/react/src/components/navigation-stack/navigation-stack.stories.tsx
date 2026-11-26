"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { NavigationStack } from "./navigation-stack"

const meta = {
  title: "Controls/NavigationStack",
  args: { children: "Root", getDestinationKey: String, renderDestination: String },
  component: NavigationStack,
} satisfies Meta<typeof NavigationStack>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock
      title="Content"
      details="The application supplies values and destination content; the stack owns transitions and focus."
    >
      <NavigationStack<string>
        getDestinationKey={(value) => value}
        renderDestination={(value, navigation) => (
          <>
            <Text as="h2" variant="title2" tabIndex={-1}>
              {value}
            </Text>
            <Button aria-label="Open chapter" onClick={() => navigation.push("Next chapter")}>
              Open chapter
            </Button>
          </>
        )}
      >
        {(navigation) => (
          <>
            <Text as="h2" variant="title2" tabIndex={-1}>
              Root
            </Text>
            <Button aria-label="Open chapter" onClick={() => navigation.push("Chapter")}>
              Open chapter
            </Button>
          </>
        )}
      </NavigationStack>
    </StoryBlock>
  ),
}
