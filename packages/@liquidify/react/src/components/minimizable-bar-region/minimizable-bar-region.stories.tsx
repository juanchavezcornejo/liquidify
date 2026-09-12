import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { MinimizableBarRegion } from "./minimizable-bar-region"

const meta = {
  title: "Controls/MinimizableBarRegion",
  component: MinimizableBarRegion,
  args: {
    mode: "independent",
    defaultMinimized: true,
    expandLabel: "Expand actions",
    items: [{ id: "action", content: <Button>Action</Button> }],
  },
} satisfies Meta<typeof MinimizableBarRegion>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <MinimizableBarRegion {...args} />
    </StoryBlock>
  ),
}

/** The application owns whether its controls are disabled. */
export const DisabledControls: StoryObj<typeof meta> = {
  ...Default,
  args: { trigger: (props) => <Button {...props} disabled /> },
}
