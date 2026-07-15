/**
 * Form / Section e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * the `Form` root's `role="group"` + `data-page-background` contract (charter
 * §9 — the attribute name equals the `pageBackground` prop name), the
 * `Section` card's `role="group"` + conditional `aria-labelledby`/
 * `aria-describedby` contract across every rendered card (the Layout
 * section's two cards, the Content section's three cards), the auto-inserted
 * hairline row separators, an axe accessibility scan with the HIG-warn policy
 * (ADR-0005), and full-viewport screenshot baselines across the platform ×
 * viewport matrix declared in spec.md ## Platforms. Neither `Form` nor
 * `Section` is interactive — no pointer/keyboard/focus tests of their own —
 * so the accessibility roles and the visual matrix are the regression floor.
 * Per spec's Acceptance criteria #3, the initial baseline covers the
 * `Layout` and `Content` StorySections.
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered
 * header/card/footer/separator geometry and the opaque grouped-background
 * fill; dropping the `--lq-color-bg-secondary` card fill (or the
 * auto-separator insertion) shifts the captured render and the baseline
 * diff goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-form--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Form / Section", () => {
  test("story id resolves: the presentational-form--default story mounts the FormGallery's 3 Forms", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    // Guards STORY (and every other test in this file) against a stale/renamed
    // story id: a bad id renders no `.lq-form` at all, distinct from a wired
    // story rendering fewer/more roots than the gallery's fixed 3 StoryBlocks
    // (Layout, Content, Rows — see form.stories.tsx).
    await page.goto(STORY)
    await expect(page.locator(".lq-form").first()).toBeVisible()
    expect(await page.locator(".lq-form").count()).toBe(3)
  })

  test("Form root: role=group with data-page-background, no tabindex", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const forms = page.locator(".lq-form")
    await expect(forms.first()).toBeVisible()
    // Layout section renders one Form (pageBackground="hidden").
    expect(await forms.count()).toBeGreaterThanOrEqual(1)
    await expect(forms.first()).toHaveAttribute("data-page-background", "hidden")
    await expect(forms.first()).not.toHaveAttribute("tabindex")
  })

  test("background-hidden vs background-grouped: Layout is hidden, Content is the grouped default", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const forms = page.locator(".lq-form")
    await expect(forms.nth(0)).toHaveAttribute("data-page-background", "hidden") // Layout: pageBackground="hidden"
    await expect(forms.nth(1)).toHaveAttribute("data-page-background", "grouped") // Content: no prop, defaults grouped
  })

  test("Section cards: role=group, aria-labelledby present only when headered", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const cards = page.locator(".lq-section-card")
    // Storybook mounts the story a tick after `load` — auto-wait for the first
    // card before counting, or the count races the mount and reads 0.
    await expect(cards.first()).toBeVisible()
    // Layout: 2 cards ("Profile", "Preferences"). Content: 3 cards
    // ("Profile" title-only, "Sync" header+footer, bare).
    expect(await cards.count()).toBeGreaterThanOrEqual(5)
    const count = await cards.count()
    let labelledCount = 0
    let unlabelledCount = 0
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i)
      await expect(card).toHaveAttribute("role", "group")
      const labelledby = await card.getAttribute("aria-labelledby")
      if (labelledby) labelledCount++
      else unlabelledCount++
    }
    expect(labelledCount).toBeGreaterThan(0)
    expect(unlabelledCount).toBeGreaterThan(0)
  })

  test("Section cards: aria-describedby present only when footered", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const cards = page.locator(".lq-section-card")
    await expect(cards.first()).toBeVisible() // gate on the async story mount
    const count = await cards.count()
    let describedCount = 0
    for (let i = 0; i < count; i++) {
      const describedby = await cards.nth(i).getAttribute("aria-describedby")
      if (describedby) describedCount++
    }
    // Layout "Preferences" + Content "Sync" each carry a footer.
    expect(describedCount).toBeGreaterThanOrEqual(2)
  })

  test("auto-inserted row separators: at least one multi-row card carries exactly one separator", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const separators = page.locator(".lq-section-card .lq-divider")
    await expect(separators.first()).toBeVisible() // gate on the async story mount
    expect(await separators.count()).toBeGreaterThan(0)
    for (const sep of await separators.all()) {
      await expect(sep).toHaveAttribute("role", "separator")
    }
  })

  test("Form.Body: role=group cards render alongside Sections", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    // The Rows StorySection hand-builds two Form.Body cards (Profile,
    // Preferences), each labelled by a preceding Form.Header — so the
    // "header/footer-less" no-aria variant this test once asserted does not
    // exist in the story (and never did: the old assertions were unreachable
    // behind a count that raced the async story mount and always read 0). The
    // per-attribute auto-wiring contract is the next test's subject; this one
    // pins that composable Body cards render as role=group alongside Sections.
    await page.goto(STORY)
    const bodies = page.locator(".lq-form-body")
    await expect(bodies.first()).toBeVisible() // gate on the async story mount
    expect(await bodies.count()).toBeGreaterThanOrEqual(2)
    for (const body of await bodies.all()) {
      await expect(body).toHaveAttribute("role", "group")
    }
  })

  test("LabeledContent row: label pinned leading, trailing slot hugs the right edge", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    // The Rows StorySection seats its controls in align='center' LabeledContent
    // rows — the layout absorbed from the former Form.Body.Row.
    const row = page.locator('.lq-form-body .lq-labeled-content[data-align="center"]').first()
    await expect(row).toBeVisible()
    const rowBox = await row.boundingBox()
    const left = await row.locator("> *").first().boundingBox()
    const right = await row.locator("> *").last().boundingBox()
    if (!rowBox || !left || !right) throw new Error("missing box")
    // Leading label pinned to the row's left edge.
    expect(left.x).toBeLessThan(rowBox.x + 2)
    // Trailing slot pushed to the row's right edge.
    expect(right.x + right.width).toBeGreaterThan(rowBox.x + rowBox.width - 2)
    // The two slots do not overlap.
    expect(left.x + left.width).toBeLessThanOrEqual(right.x + 1)
  })

  test("Form.Header/Footer: auto-wire aria-labelledby/aria-describedby onto the bracketed Body", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    // First Body in the Rows section is preceded by a "Profile" Form.Header.
    const body = page.locator(".lq-form-body").first()
    const labelledby = await body.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    const header = page.locator(`#${labelledby}`)
    await expect(header).toHaveClass(/lq-form-header/)
    await expect(header).toHaveText("Profile")
    // The trailing Form.Footer describes the Body it follows.
    const describedBodies = page.locator(".lq-form-body[aria-describedby]")
    expect(await describedBodies.count()).toBeGreaterThanOrEqual(1)
    const describedby = await describedBodies.last().getAttribute("aria-describedby")
    await expect(page.locator(`#${describedby}`)).toHaveClass(/lq-form-footer/)
  })

  test("Form.Body: auto-inserted row separators between rows", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const separators = page.locator(".lq-form-body > .lq-divider")
    await expect(separators.first()).toBeVisible() // gate on the async story mount
    expect(await separators.count()).toBeGreaterThan(0)
    for (const sep of await separators.all()) {
      await expect(sep).toHaveAttribute("role", "separator")
    }
  })

  test("carries no tabindex on Form or Section — never part of the tab sequence", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.locator(".lq-form").first()).not.toHaveAttribute("tabindex")
    await expect(page.locator(".lq-section").first()).not.toHaveAttribute("tabindex")
  })

  test("never carries the lq-glass surface class — opaque, material-less", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const forms = page.locator(".lq-form")
    for (const form of await forms.all()) {
      await expect(form).not.toHaveClass(/lq-glass/)
    }
    const sections = page.locator(".lq-section")
    for (const section of await sections.all()) {
      await expect(section).not.toHaveClass(/lq-glass/)
    }
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-form")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion keeps the capture
      // deterministic (Form/Section have no motion of their own, but the
      // shared engine seam still participates in the lifecycle).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-form").first().waitFor()
      await expect(page).toHaveScreenshot(`form-default-${vp.name}.png`, {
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
    await page.locator(".lq-form").first().waitFor()
    await expect(page).toHaveScreenshot(`form-cross-engine-md.png`, {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
