/**
 * Glass isolation story — Tier-2 per-axis grading surface (visual-fidelity
 * lifecycle plan).
 *
 * Drives {@link GlassIsolationSwatch} from the Storybook toolbar (Lab
 * background / platform / layout) and story args (`material`, `perf`,
 * `isolate`). The Playwright spec at
 * `apps/playground/src/lab/__e2e__/glass-isolation.e2e.spec.ts` sweeps the
 * args via `?args=…` and the platform via `?globals=labPlatform:…`, capturing a
 * baseline per axis so a single engine-token change diffs a single slice.
 *
 * Args (not globals) carry material/perf/isolate so the same story id renders
 * every cell — Storybook serialises them into the URL the spec builds.
 */

import { GLASS_MATERIALS, GLASS_PERF_MODES, type GlassMaterial, type GlassPerf } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { GlassIsolationSwatch, ISOLATE_MODES, type IsolateMode } from "./GlassIsolationSwatch"

const meta = {
  title: "Lab/GlassIsolation",
  component: GlassIsolationSwatch,
  parameters: {
    layout: "fullscreen",
  },
  argTypes: {
    material: { control: "select", options: GLASS_MATERIALS },
    perf: { control: "radio", options: GLASS_PERF_MODES },
    isolate: { control: "radio", options: ISOLATE_MODES },
  },
} satisfies Meta<typeof GlassIsolationSwatch>

export default meta

type Story = StoryObj<typeof meta>

/**
 * Default: regular material, high perf, full composite — driven by the toolbar
 * controls when viewed interactively.
 *
 * The e2e spec drives the same story id across the whole engine matrix via
 * plain `?m=&p=&iso=` query params (Storybook's own `args` URL param is
 * ignored by this build; plain params survive on the iframe URL — verified).
 * `render` reads those params and falls back to the interactive args, so the
 * control panel still works while the spec stays fully deterministic.
 */
export const Default: Story = {
  args: {
    material: "regular",
    perf: "high",
    isolate: "composite",
  },
  render: (args) => {
    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "")
    const material = (params.get("m") as GlassMaterial | null) ?? args.material
    const perf = (params.get("p") as GlassPerf | null) ?? args.perf
    const isolate = (params.get("iso") as IsolateMode | null) ?? args.isolate
    return <GlassIsolationSwatch material={material} perf={perf} isolate={isolate} />
  },
}
