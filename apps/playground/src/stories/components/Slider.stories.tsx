import { Caption, Stack } from "@liquidify/react/story-kit"
import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Slider } from "../../lab/FlagshipMotion"

function SliderPage(): ReactElement {
  return (
    <Stack>
      <Caption>
        Glass slider: the thumb grows into a transparent magnifier on press that follows the pointer. The blue fill bows
        through the lens; the thumb contracts opaque on release.
      </Caption>
      <Slider />
    </Stack>
  )
}

const meta = {
  title: "Controls/Slider",
  component: SliderPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SliderPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
