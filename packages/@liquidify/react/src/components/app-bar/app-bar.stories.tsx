import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { TextField } from "../text-field/text-field"
import { AppBar } from "./app-bar"

const meta = {
  title: "Presentational/AppBar",
  component: AppBar,
  args: {
    placement: "top",
    slots: { start: <Button>Back</Button>, center: <TextField aria-label="Search" />, end: <Button>Done</Button> },
  },
} satisfies Meta<typeof AppBar>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <AppBar {...args} />
    </StoryBlock>
  ),
}

/** The application owns whether its controls are disabled. */
export const DisabledControls: StoryObj<typeof meta> = {
  ...Default,
  args: {
    slots: {
      start: <Button disabled>Back</Button>,
      center: <TextField disabled aria-label="Search" />,
      end: <Button disabled>Done</Button>,
    },
  },
}
