import { Caption, Stack } from "@liquidify/react/story-kit"
import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Dropdown } from "../../lab/FlagshipMotion"

function DropdownPage(): ReactElement {
  return (
    <Stack>
      <Caption>
        Glass dropdown: the menu blooms from the trigger as a frosted lens, sharpening from blur as the lens settles.
        Content inside clears as the glass resolves.
      </Caption>
      <Dropdown />
    </Stack>
  )
}

const meta = {
  title: "Controls/Dropdown",
  component: DropdownPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DropdownPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
