import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Segmented } from "../../lab/FlagshipMotion"

function SegmentedPage(): ReactElement {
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
        Glass segmented control: the indicator glides between segments with velocity-coupled stretching. Drag the active
        pill across the track to see the glass elongate mid-flight.
      </p>
      <Segmented />
    </div>
  )
}

const meta = {
  title: "Components/Segmented",
  component: SegmentedPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SegmentedPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
