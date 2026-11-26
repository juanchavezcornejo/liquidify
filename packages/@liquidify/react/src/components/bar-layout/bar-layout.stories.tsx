import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { TextField } from "../text-field/text-field"
import { BarLayout } from "./bar-layout"

const meta = {
  title: "Presentational/BarLayout",
  component: BarLayout,
  args: {
    start: <Button aria-label="Back">Back</Button>,
    center: <TextField aria-label="Search" />,
    end: <Button aria-label="Done">Done</Button>,
  },
} satisfies Meta<typeof BarLayout>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <BarLayout {...args} />
    </StoryBlock>
  ),
}

/** The application owns whether its controls are disabled. */
export const DisabledControls: StoryObj<typeof meta> = {
  ...Default,
  args: {
    start: (
      <Button aria-label="Back" disabled>
        Back
      </Button>
    ),
    center: <TextField disabled aria-label="Search" />,
    end: (
      <Button aria-label="Done" disabled>
        Done
      </Button>
    ),
  },
}
