import { Caption, Stack } from "@liquidify/react/story-kit"
import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Toggle } from "../../lab/FlagshipMotion"

function TogglePage(): ReactElement {
  return (
    <Stack>
      <Caption>
        Glass toggle: thumb floods the track as a circular lens on press, contracts to the far side on release. Supports
        tap and drag. Try dragging across the threshold.
      </Caption>
      <Toggle />
    </Stack>
  )
}

const meta = {
  title: "Controls/Toggle",
  component: TogglePage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof TogglePage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
