/**
 * Fidelity board story (LQ-514) — background-keyed side-by-side grading.
 *
 * Pick a background and platform from the Storybook toolbar (`Lab background`,
 * `Lab platform`); the board pins the real iOS capture for that background
 * (light + dark) beside the live engine output over the same background. Grade
 * each by eye against `docs/fidelity-rubric.md`. This is a human checkpoint — not
 * a Playwright baseline — because the engine and Apple's renderer cannot be
 * pixel-matched.
 */
import type { Meta, StoryObj } from "@storybook/react"
import { LAB_BACKGROUND_KINDS, type LabBackgroundKind } from "../backgrounds"
import { FidelityBoard } from "./FidelityBoard"

const meta = {
  title: "Lab/FidelityBoard",
  component: FidelityBoard,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof FidelityBoard>

export default meta

type Story = StoryObj<typeof meta>

/**
 * Reads the background + platform from the toolbar globals. `none` is a real
 * background now (the plain system backdrop), so it flows through and the board
 * grades it against light_none/dark_none.
 */
export const Default: Story = {
  args: { background: "none", platform: "ios" },
  render: (_args, { globals }) => {
    const raw = globals.labBackground as string | undefined
    const background = (
      raw && (LAB_BACKGROUND_KINDS as readonly string[]).includes(raw) ? raw : "checker"
    ) as LabBackgroundKind
    const platform = (globals.labPlatform ?? "ios") as "ios" | "ipados" | "macos"
    return <FidelityBoard background={background} platform={platform} />
  },
}
