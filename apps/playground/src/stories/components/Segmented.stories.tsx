import { Caption, Stack } from "@liquidify/react/story-kit"
import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Segmented } from "../../lab/FlagshipMotion"

function SegmentedPage(): ReactElement {
  return (
    <Stack>
      <Caption>
        Glass segmented control: the indicator glides between segments with velocity-coupled stretching. Drag the active
        pill across the track to see the glass elongate mid-flight.
      </Caption>
      <Segmented />
    </Stack>
  )
}

const meta = {
  title: "Controls/Segmented",
  component: SegmentedPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SegmentedPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
