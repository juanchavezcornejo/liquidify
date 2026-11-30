import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { ExpandableBarRegion } from "./expandable-bar-region"

const meta = {
  title: "Controls/ExpandableBarRegion",
  component: ExpandableBarRegion,
  args: {
    actionLabels: { expand: "Expand actions", close: "Close actions" },
    label: "Actions",
    items: [{ id: "action", content: <Button aria-label="Action">Action</Button> }],
  },
} satisfies Meta<typeof ExpandableBarRegion>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <ExpandableBarRegion {...args} />
    </StoryBlock>
  ),
}

/** The application owns whether its controls are disabled. */
export const DisabledControls: StoryObj<typeof meta> = {
  ...Default,
  args: { trigger: (props) => <Button loadingLabel="Loading" {...props} disabled /> },
}

export const LocalizedActions: StoryObj<typeof meta> = {
  args: { label: "Mi Área", actionLabels: { expand: "Abrir Mi Área", close: "Cerrar Mi Área" } },
  render: (args) => <ExpandableBarRegion {...args} />,
}
