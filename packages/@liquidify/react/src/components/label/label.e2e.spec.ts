/**
 * Label e2e + a11y matrix — LQ-tbd.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * per-`variant` DOM structure (icon presence/absence, title presence, the
 * `.lq-label-visually-hidden` clip-not-remove treatment), an axe
 * accessibility scan with the HIG-warn policy (ADR-0005), and a structural
 * pass across the viewport matrix declared in spec.md ## Platforms. Label is
 * non-interactive (no hover/press/focus/keyboard state exists — see spec.md
 * ## Interaction) so there are no gesture tests here.
 *
 * The per-viewport loop below now also carries a plain `@visual` regression
 * baseline (state_baselines/visual_regression gates require one for every
 * changed component) — it catches CSS/layout regressions against itself, not
 * against an authentic Apple render. This build still explicitly skipped the
 * simulator-reference pipeline (no `refs/sim/label/` capture — see spec.md
 * ## Out of scope), so there is no simulator-fidelity grading here; revisit
 * once a capture lands.
 *
 * Accessible-name note: the root `<span>` (and its `.lq-label-title` /
 * `.lq-label-visually-hidden` children) carry no ARIA role, so the browser's
 * accname computation does not expose a formal "accessible name" property on
 * these role-less containers (verified empirically — `toHaveAccessibleName`
 * resolves to `""` on a bare `<span>` regardless of content). What actually
 * matters per spec.md ## Accessibility — "relying on the title's own
 * text-node semantics" — is that the title's text stays present as a node in
 * the accessibility tree (unlike the `aria-hidden` icon, which is excluded
 * from it) in every variant, including `iconOnly`'s visually-clipped one.
 * These tests assert exactly that via `locator.ariaSnapshot()`, which
 * reflects the same underlying accessibility tree axe/screen-readers read.
 *
 * Mutation-Probe coverage: the DOM-structure assertions pin exactly which
 * child renders in each `variant` (icon dropped vs. title clipped-not-removed
 * vs. both visible); a `showIcon`/`titleClassName` regression flips a
 * structural assertion red immediately, no screenshot needed.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

// `Default` (label.stories.tsx) is the StorySection sweep that renders all
// three `variant` values side by side (spec.md ## Anatomy's Styles note), so
// it is the target for the per-variant DOM/a11y/glass/tabindex assertions and
// the viewport-matrix loop below.
const STORY = "/iframe.html?id=presentational-label--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Label", () => {
  test("titleAndIcon (default variant): icon and title both render, title text is in the a11y tree", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const label = page.locator('.lq-label[data-variant="titleAndIcon"]').first()
    await expect(label).toBeVisible()

    const icon = label.locator(".lq-label-icon")
    await expect(icon).toBeVisible()
    await expect(icon).toHaveAttribute("aria-hidden", "true")

    const title = label.locator(".lq-label-title")
    await expect(title).toBeVisible()
    await expect(label.locator(".lq-label-visually-hidden")).toHaveCount(0)

    const titleText = (await title.textContent())?.trim()
    expect(titleText).toBeTruthy()
    // The title's text node is exposed in the a11y tree; the aria-hidden
    // icon's content is not — the accessible content resolves to the title.
    expect(await label.ariaSnapshot()).toContain(titleText as string)
  })

  test("iconOnly: title is clipped (.lq-label-visually-hidden), not removed — stays in the DOM and the a11y tree", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const label = page.locator('.lq-label[data-variant="iconOnly"]').first()
    await expect(label).toBeVisible()

    const icon = label.locator(".lq-label-icon")
    await expect(icon).toBeVisible()
    await expect(icon).toHaveAttribute("aria-hidden", "true")

    // Title swaps wholesale to the visually-hidden treatment — never both
    // classes, never display:none/absent.
    const hiddenTitle = label.locator(".lq-label-visually-hidden")
    await expect(hiddenTitle).toHaveCount(1)
    await expect(hiddenTitle).toBeAttached()
    await expect(label.locator(".lq-label-title")).toHaveCount(0)

    const titleText = (await hiddenTitle.textContent())?.trim()
    expect(titleText).toBeTruthy()
    // Clipped-but-present: the title's text node still surfaces in the a11y
    // tree even though `.lq-label-visually-hidden` clips its paint — this is
    // the whole point of clip-path over display:none (spec.md
    // ## Accessibility).
    expect(await label.ariaSnapshot()).toContain(titleText as string)
  })

  test("titleOnly: icon is dropped from the DOM entirely, even when supplied — title remains in the a11y tree", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const label = page.locator('.lq-label[data-variant="titleOnly"]').first()
    await expect(label).toBeVisible()

    // Not merely hidden — absent. showIcon is false unconditionally in this
    // variant regardless of whether an `icon` prop value was supplied.
    await expect(label.locator(".lq-label-icon")).toHaveCount(0)

    const title = label.locator(".lq-label-title")
    await expect(title).toBeVisible()
    await expect(label.locator(".lq-label-visually-hidden")).toHaveCount(0)

    const titleText = (await title.textContent())?.trim()
    expect(titleText).toBeTruthy()
    expect(await label.ariaSnapshot()).toContain(titleText as string)
  })

  test("no .lq-label instance carries the lq-glass class or a data-glass-* attribute — Label is material-less", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const labels = page.locator(".lq-label")
    await expect(labels.first()).toBeVisible()
    const count = await labels.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      const el = labels.nth(i)
      await expect(el).not.toHaveClass(/lq-glass/)
      const hasGlassAttr = await el.evaluate((node) =>
        Array.from(node.attributes).some((attr) => attr.name.startsWith("data-glass-")),
      )
      expect(hasGlassAttr).toBe(false)
    }
  })

  test("no .lq-label instance carries tabindex — never part of the tab sequence", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const labels = page.locator(".lq-label")
    await expect(labels.first()).toBeVisible()
    const count = await labels.count()
    for (let i = 0; i < count; i++) {
      await expect(labels.nth(i)).not.toHaveAttribute("tabindex")
    }
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-label")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`renders structurally sound at viewport (${vp.name})`, { tag: ["@safari", "@firefox"] }, async ({ page }) => {
      // Structural-only (see file header) — asserts the §Platforms viewport
      // matrix is visited and the glass-free, structural contract holds at
      // each width. Label has no component-owned platform delta (spec.md
      // ## Platforms), so there is no per-viewport geometry beyond the plain
      // regression baseline below.
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      const label = page.locator(".lq-label").first()
      await expect(label).toBeVisible()
      await expect(label).not.toHaveClass(/lq-glass/)
    })

    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-label").first().waitFor()
      await expect(page).toHaveScreenshot(`label-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative cross-engine visual state (audit §6.9 / P1.9 browser
  // matrix): a single `md` breakpoint capture tagged for both WebKit and
  // Firefox, distinct from the Chromium-only per-viewport baselines above.
  // Runs on `visual` (Chromium, untagged-inclusive), `visual-webkit`, and
  // `visual-firefox`; each project's baseline lives under its own
  // `{projectName}` snapshot subfolder (playwright.config.ts
  // snapshotPathTemplate) so none collide with or overwrite the existing
  // per-viewport Chromium baselines.
  test("screenshot baseline — cross-engine representative (md)", { tag: ["@visual", "@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.locator(".lq-label").first().waitFor()
    await expect(page).toHaveScreenshot(`label-cross-engine-md.png`, {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
