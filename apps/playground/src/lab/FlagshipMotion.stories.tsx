/**
 * Flagship behaviour bench (LQ-514 exit demo). Recreates the `videos/`
 * interactions — toggle inflate, slider lens, segmented slide, dropdown
 * morph — from engine primitives only. The `Lab background` toolbar selects
 * the backdrop the warp samples.
 */
import type { Meta, StoryObj } from "@storybook/react"
import { FlagshipMotion } from "./FlagshipMotion"

const meta = {
  title: "Lab/FlagshipMotion",
  component: FlagshipMotion,
  parameters: { layout: "centered" },
} satisfies Meta<typeof FlagshipMotion>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
