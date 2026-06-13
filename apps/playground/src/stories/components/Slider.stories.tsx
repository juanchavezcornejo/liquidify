import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Slider } from "../../lab/FlagshipMotion"

function SliderPage(): ReactElement {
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
        Glass slider: the thumb grows into a transparent magnifier on press that follows the pointer. The blue fill bows
        through the lens; the thumb contracts opaque on release.
      </p>
      <Slider />
    </div>
  )
}

const meta = {
  title: "Components/Slider",
  component: SliderPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SliderPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
