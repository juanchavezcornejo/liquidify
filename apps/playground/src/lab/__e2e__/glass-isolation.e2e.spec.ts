/**
 * Glass isolation — Tier-2 per-axis visual baselines (visual-fidelity lifecycle
 * plan).
 *
 * Captures one screenshot per *isolated engine layer* so a single token change
 * diffs a single baseline slice instead of every component composite. Baselines
 * land under `…/glass-isolation.e2e.spec.ts/<projectName>/<isolate>/<cell>.png`
 * — the `<isolate>` directory is the decoupling boundary:
 *
 *   - retune `--lq-glass-engine-saturate`      → only `frost/*` diff;
 *   - retune a material displacement multiplier → only `refraction/<material>` diff;
 *   - retune the tint / specular tokens         → only `tintRim/*` diff.
 *
 * Tagged `@visual` so the pre-push gate (scripts/checks/visual_regression.py)
 * selects it. Drives the `Lab/GlassIsolation` story; args carry the engine cell
 * (material / perf / isolate), globals carry the platform + a deterministic
 * static background.
 */
import { expect, test } from "@playwright/test"

const STORY_ID = "lab-glassisolation--default"

type Platform = "ios" | "ipados" | "macos"
type Material = "regular" | "interactive" | "clear"
type Isolate = "composite" | "refraction" | "frost" | "tintRim"

interface Cell {
  readonly isolate: Isolate
  readonly material: Material
  readonly perf: "low" | "high"
  readonly platform: Platform
}

/**
 * The matrix is deliberately small and axis-aligned, not a full cross-product:
 * each cell exercises the axis its `isolate` layer actually depends on.
 *  - every isolate × a light/mid/heavy material at the iOS baseline;
 *  - plus a frost platform sweep, because L2 blur is platform-scoped.
 */
const ISOLATES: readonly Isolate[] = ["composite", "refraction", "frost", "tintRim"]
const MATERIALS: readonly Material[] = ["regular", "interactive", "clear"]

const CELLS: readonly Cell[] = [
  ...ISOLATES.flatMap((isolate) =>
    MATERIALS.map((material): Cell => ({ isolate, material, perf: "high", platform: "ios" })),
  ),
  // L2 blur is set per platform × material — sweep the frost axis across the
  // other two platforms (iOS regular already captured above).
  { isolate: "frost", material: "regular", perf: "high", platform: "ipados" },
  { isolate: "frost", material: "regular", perf: "high", platform: "macos" },
]

const storyUrl = (cell: Cell): string => {
  // material/perf/isolate ride plain query params the story's render reads
  // (Storybook's `args` URL param is ignored by this build); platform rides a
  // global the lab decorator stamps on <html data-platform>.
  const params = `m=${cell.material}&p=${cell.perf}&iso=${cell.isolate}`
  const globals = `labPlatform:${cell.platform};labBackground:checker;labMotion:static;labLayout:solo`
  return `/iframe.html?id=${STORY_ID}&viewMode=story&${params}&globals=${encodeURIComponent(globals)}`
}

test.describe("Glass engine · per-axis isolation", () => {
  for (const cell of CELLS) {
    const name = `${cell.isolate}/${cell.platform}-${cell.material}-${cell.perf}.png`
    test(`isolate ${name}`, { tag: ["@visual", "@safari"] }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: 800, height: 600 })
      await page.goto(storyUrl(cell))
      // The pane mounts with the lq-glass class; wait for it so the engine
      // cascade (filter id + frost) has resolved before capture.
      const swatch = page.locator(".lq-glass").first()
      await swatch.waitFor()
      // Lock the two axes the baseline name encodes: the cell's material on the
      // surface (param path) and the platform on <html> (globals path). A
      // mismatch here means the cell rendered the wrong engine state, so the
      // baseline would be silently mislabelled.
      await expect(swatch).toHaveAttribute("data-glass-material", cell.material)
      await expect(page.locator("html")).toHaveAttribute("data-platform", cell.platform)
      await expect(page).toHaveScreenshot(name, { maxDiffPixelRatio: 0.005 })
    })
  }
})
