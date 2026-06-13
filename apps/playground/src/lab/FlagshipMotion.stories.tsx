/**
 * Flagship behaviour bench (LQ-514 exit demo). Recreates the `videos/`
 * interactions — toggle inflate, slider lens, segmented slide, dropdown
 * morph — from engine primitives only. The `Lab background` toolbar selects
 * the backdrop the warp samples.
 */
import { GLASS_MATERIALS, type GlassMaterial } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { FlagshipMotion } from "./FlagshipMotion"

/** Story-arg sentinel: defer to the `Lab material` toolbar global. */
const INHERIT = "default"

const meta = {
  title: "Lab/FlagshipMotion",
  component: FlagshipMotion,
  parameters: { layout: "centered" },
  argTypes: {
    // The text panels' default material. `default` defers to the toolbar
    // global; a concrete tier overrides it for this page.
    material: { control: "select", options: [INHERIT, ...GLASS_MATERIALS] },
  },
  // The arg drives the render below; `material` itself is forwarded only when a
  // concrete tier is chosen, so `default` falls through to the toolbar global.
  args: { material: INHERIT },
  render: ({ material }) => (
    <FlagshipMotion material={material === INHERIT ? undefined : (material as GlassMaterial)} />
  ),
} satisfies Meta<{ material: string }>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
