/**
 * Panels-only fidelity page (panels-fidelity push).
 *
 * Renders the glass engine as a bare panel matrix — one pane per material — with
 * no component implementations. The Storybook toolbar selects the backdrop
 * (`Lab background`), the platform (`Lab platform`), and light/dark
 * (`Lab layout = split`); plain query params (`?l4=1&platform=&lightx=&lighty=`)
 * drive the L4 WebGL refraction and the scripted light pose. The autonomous
 * vision-grading loop captures this page in both Playwright projects and scores
 * it against `docs/fidelity-rubric.md`.
 *
 * The `args` URL param is ignored by this Storybook build, so the panel matrix
 * reads its config from plain query params (`PanelsMatrix.parsePanelsParams`),
 * not story args — matching the `glass-isolation` lab convention.
 */
import type { Meta, StoryObj } from "@storybook/react"
import type { LabBackgroundKind } from "./backgrounds"
import { LAB_BACKGROUND_KINDS } from "./backgrounds"
import type { PanelsParams } from "./GlassPanelStack"
import { PanelsMatrix, parsePanelsParams } from "./PanelsMatrix"

/** Platforms the toolbar can drive (must match parsePanelsParams). */
const PLATFORMS: readonly string[] = ["macos", "ipados", "ios"]

const meta = {
  title: "Lab/Panels",
  component: PanelsMatrix,
  parameters: {
    layout: "fullscreen",
    // The Panels page owns its backdrop (GlassPanelStack paints the selected
    // background inside the phone frame); suppress the decorator's full-bleed copy
    // so there is exactly ONE background (LQ-515).
    labOwnsBackground: true,
    // …and owns `<html data-platform>` (GlassPanelStack stamps it from the
    // resolved platform). Without this the labPlatformDecorator's macOS default
    // would overwrite the per-cell platform and render every cell as macOS
    // (LQ-517).
    labOwnsPlatform: true,
  },
} satisfies Meta<typeof PanelsMatrix>

export default meta

type Story = StoryObj<typeof meta>

/**
 * The panel matrix. Platform / scheme / L4 / light pose come from the iframe URL
 * query string (the deterministic path the Playwright loop drives). The backdrop
 * comes from the `Lab background` toolbar global for interactive viewing — unless
 * an explicit `?bg=` query param is present (the e2e drives one per cell), which
 * wins so the captured baselines stay deterministic.
 */
export const Default: Story = {
  render: (_args, { globals }) => {
    const search = typeof window !== "undefined" ? window.location.search : ""
    const params = parsePanelsParams(search)
    const query = new URLSearchParams(search)
    // Background + platform are toolbar-driven for interactive viewing, but an
    // explicit query param wins (the deterministic e2e drives one per cell), so
    // the captured baselines stay stable.
    const hasBgQuery = query.has("bg")
    const toolbarBg = globals.labBackground as string | undefined
    const bg =
      hasBgQuery || toolbarBg === undefined || !(LAB_BACKGROUND_KINDS as readonly string[]).includes(toolbarBg)
        ? params.bg
        : (toolbarBg as LabBackgroundKind)
    const hasPlatformQuery = query.has("platform")
    const toolbarPlatform = globals.labPlatform as PanelsParams["platform"] | undefined
    const platform =
      hasPlatformQuery || toolbarPlatform === undefined || !PLATFORMS.includes(toolbarPlatform)
        ? params.platform
        : toolbarPlatform
    return <PanelsMatrix params={{ ...params, bg, platform }} />
  },
}
