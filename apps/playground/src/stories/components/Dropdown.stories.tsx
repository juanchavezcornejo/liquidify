import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Dropdown } from "../../lab/FlagshipMotion"

function DropdownPage(): ReactElement {
  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: 24,
        padding: 8,
      }}
    >
      <p style={{ margin: 0, fontSize: 13, color: "rgba(0,0,0,0.55)", maxWidth: 360 }}>
        Glass dropdown: the menu blooms from the trigger as a frosted lens, sharpening from blur as the lens settles.
        Content inside clears as the glass resolves.
      </p>
      <Dropdown />
    </div>
  )
}

const meta = {
  title: "Components/Dropdown",
  component: DropdownPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DropdownPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
