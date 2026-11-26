import { Button, Sidebar } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { BarLayout } from "../layouts/BarLayout"
import { BarSearchField } from "../layouts/BarSearchField"

const meta: Meta<typeof BarLayout> = {
  title: "Templates/Bar layout",
  component: BarLayout,
  parameters: { layout: "padded" },
  args: { shouldShrink: true, shouldGrow: false, visualDebug: false },
  argTypes: { gap: { control: "inline-radio", options: ["compact", "regular", "spacious"] } },
}
export default meta
type Story = StoryObj<typeof meta>

export const ThreeSlots: Story = {
  render: (args) => (
    <BarLayout
      {...args}
      start={<Button aria-label="Back to collection">Back to collection</Button>}
      center={<BarSearchField />}
      end={<Button aria-label="Done">Done</Button>}
    />
  ),
}
export const GrowingCenter: Story = { ...ThreeSlots, args: { shouldGrow: true } }
export const VisualDebug: Story = { ...ThreeSlots, args: { visualDebug: true } }
export const EndOnly: Story = { args: { end: <Button aria-label="Done">Done</Button> } }
export const Empty: Story = {}

export const WithSidebar: Story = {
  ...ThreeSlots,
  args: {
    sidebar: (
      <Sidebar>
        <Sidebar.Item aria-label="Library" value="library">
          Library
        </Sidebar.Item>
      </Sidebar>
    ),
  },
}

export const RenderFunctions: Story = {
  render: function RenderFunctions(args) {
    const [open, setOpen] = useState(true)
    return (
      <BarLayout
        {...args}
        start={() => (
          <Button aria-label={open ? "Hide slots" : "Show slots"} onClick={() => setOpen((value) => !value)}>
            {open ? "Hide slots" : "Show slots"}
          </Button>
        )}
        center={() => (open ? <BarSearchField /> : null)}
        end={() => <Button aria-label="Done">Done</Button>}
        sidebar={() =>
          open ? (
            <Sidebar>
              <Sidebar.Item aria-label="Library" value="library">
                Library
              </Sidebar.Item>
            </Sidebar>
          ) : null
        }
      />
    )
  },
}
