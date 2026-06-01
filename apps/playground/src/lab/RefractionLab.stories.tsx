/**
 * Refraction Lab story (LQ-424).
 *
 * Full-bleed grading surface for the glass engine. Every Button
 * variant × border-radius cell is rendered against the Lab background
 * selected from the Storybook toolbar (`Lab background`, `Lab motion`,
 * `Lab layout`). The Playwright spec at
 * `packages/@liquidify/react/src/components/button/button.refraction.e2e.spec.ts`
 * captures baselines from this story under `?globals=labBackground:…`.
 *
 * `perfMode` is exposed as a story arg now (UI surface only). The
 * engine wiring that consumes `data-perf-mode` lands with LQ-425; the
 * lab ships the surface so the engine ticket can grade itself the day
 * it lands.
 */
import type { Meta, StoryObj } from "@storybook/react"
import { RefractionLabMatrix } from "./RefractionLabMatrix"

const meta = {
  title: "Lab/RefractionLab",
  component: RefractionLabMatrix,
  parameters: {
    layout: "fullscreen",
  },
  argTypes: {
    perfMode: {
      control: "radio",
      options: ["low", "high"],
    },
  },
} satisfies Meta<typeof RefractionLabMatrix>

export default meta

type Story = StoryObj<typeof meta>

/**
 * Default lab matrix at perfMode=high. Toolbar selects the background.
 */
export const Default: Story = {
  args: {
    perfMode: "high",
  },
}

/**
 * Low-fidelity perf path — engine falls back to the L1 displacement
 * with chromatic disabled (LQ-426). Surface only; engine wires in
 * LQ-425.
 */
export const PerfLow: Story = {
  args: {
    perfMode: "low",
  },
}
