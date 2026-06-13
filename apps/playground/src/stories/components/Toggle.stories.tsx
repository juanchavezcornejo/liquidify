import type { Meta, StoryObj } from "@storybook/react"
import type { ReactElement } from "react"
import { Toggle } from "../../lab/FlagshipMotion"

function TogglePage(): ReactElement {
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
        Glass toggle: thumb floods the track as a circular lens on press, contracts to the far side on release. Supports
        tap and drag. Try dragging across the threshold.
      </p>
      <Toggle />
    </div>
  )
}

const meta = {
  title: "Components/Toggle",
  component: TogglePage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof TogglePage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
