/**
 * Button e2e + a11y + screenshot matrix — LQ-419.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: pointer + keyboard activation, an axe accessibility scan, the
 * Web Animations API hover assertion, and screenshot baselines across the
 * platform x viewport matrix declared in spec.md ## Platforms. Baselines land
 * under tests/__screenshots__/ (playwright.config snapshotPathTemplate) and
 * feed the step-09 review (LQ-420).
 *
 * No live Figma reference exists (see tmp/refs/button.md); the current render
 * is the accepted baseline per the LQ-419 decision.
 *
 * Browser matrix (audit §6.9/§9): the activation/hover/axe/forced-colors
 * behavior tests below are tagged `@browser-matrix` (playwright.config wires
 * that tag into the `visual-webkit` and `visual-firefox` projects too, in
 * addition to the default `visual`/Chromium project) so the behavioral
 * contract is proven on all three engines, not just Chromium. The screenshot
 * baselines stay `@visual`-only (Chromium) per the existing gate; one
 * representative per-engine visual state is added separately, tagged
 * `@safari`/`@firefox`, with its own engine-specific baseline.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-button--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

// Click-counting helper attaches a `_clicks` counter on the DOM node and a
// listener that bumps it. The intersection cast lives inline once per
// page.evaluate because the function body is serialised across the Node ↔
// browser boundary — a top-level type alias on the Node side never reaches
// the executed page context.

test.describe("Button", () => {
  test("activates on pointer click, Space, and Enter", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Enabled" })
    await button.evaluate((node) => {
      const el = node as HTMLElement & { _clicks: number }
      el._clicks = 0
      el.addEventListener("click", () => {
        el._clicks += 1
      })
    })

    await button.click()
    await button.focus()
    await page.keyboard.press("Space")
    await page.keyboard.press("Enter")

    const clicks = await button.evaluate((node) => (node as HTMLElement & { _clicks: number })._clicks)
    expect(clicks).toBe(3)
  })

  test("hover schedules a Web Animations API animation", { tag: "@browser-matrix" }, async ({ page }) => {
    // The WAAPI hover pulse is gated on prefers-reduced-motion. Force the
    // CI runner's media preference to no-preference so the assertion never
    // races a reduced-motion default.
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Enabled" })
    // The hover scale is a short CSS transition (no fill), so a single
    // post-hover getAnimations() read can land after it finishes under
    // parallel-worker load. Each poll attempt re-performs the gesture
    // (un-hover → hover) so a missed window retries the TRANSITION, not just
    // the read — getAnimations() reports the running CSS transition.
    await expect
      .poll(
        async () => {
          await page.mouse.move(5, 5)
          await button.hover()
          return await button.evaluate((el) => el.getAnimations({ subtree: true }).length)
        },
        { timeout: 5000 },
      )
      .toBeGreaterThan(0)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    // Per ADR-0005, color-contrast violations on HIG-tokenised surfaces
    // warn but do not block; every other a11y rule still blocks.
    const blocking = await runAxeWithHigPolicy(page, ".lq-button")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Enabled" }))
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Capturing the full viewport (not just the button box) is the only
      // way the matrix produces 5 visually distinct baselines: the element
      // box renders identically at every viewport, so a locator screenshot
      // collapses the matrix into a 5-of-a-kind. Reduced motion is forced
      // to remove the WAAPI hover-pulse timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // Wait for the showcase to be attached so the layout has settled.
      // `.first()` gates on render — the Default story is a variant/size grid.
      await page.getByRole("button", { name: "Button" }).first().waitFor()
      await expect(page).toHaveScreenshot(`button-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
      if (vp.name === "md") {
        // Pair the disabled-state baseline with a functional assertion (audit
        // §9-A "Link-disabled lesson") so a visually-plausible-but-broken
        // disabled render can never become the canonical screenshot: the
        // States & Content section's "Disabled" button must actually suppress
        // clicks AND stay out of the tab order (Shape N), not merely look dim.
        // Runs AFTER the screenshot so the interaction can't perturb the
        // captured pixels (force-click leaves a lingering :active/hover paint).
        const disabledButton = page.getByRole("button", { name: "Disabled" })
        await disabledButton.evaluate((node) => {
          const el = node as HTMLElement & { _clicks: number }
          el._clicks = 0
          el.addEventListener("click", () => {
            el._clicks += 1
          })
        })
        await disabledButton.click({ force: true })
        const disabledClicks = await disabledButton.evaluate(
          (node) => (node as HTMLElement & { _clicks: number })._clicks,
        )
        expect(disabledClicks).toBe(0)
        await expect(disabledButton).toBeDisabled()
      }
    })
  }

  // The Icons section lives on the Default page below the fold, so the
  // viewport screenshots above don't capture it. Screenshot just the icon row
  // (a locator) to keep visual regression on the leading/trailing/icon-only
  // slots AND the glyph-inherits-label-colour behaviour.
  test("icons inherit label colour (Icons section)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const confirm = page.getByRole("button", { name: "Confirm" })
    await confirm.scrollIntoViewIfNeeded()
    // The Row wrapping the three icon buttons is the button's flex-row parent.
    const row = confirm.locator("..")
    await expect(row).toHaveScreenshot("button-icons.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // asChild + disabled anchor (charter §3 Shape A, P0.B4) — the merged <a>
  // must hard-suppress activation in a REAL browser: pointer press and hover
  // produce no navigation and no glass data-pop, while the root stays
  // focusable. Paired with its own baseline per the §9
  // baseline-plus-assertion rule; the screenshot is captured FIRST so the
  // interactions cannot perturb the accepted pixels.
  test("asChild disabled anchor: no navigation, no pop (As Child section)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 640, height: 480 })
    await page.goto(STORY)
    const link = page.getByRole("link", { name: "Open settings" })
    await link.scrollIntoViewIfNeeded()
    await expect(link).toHaveAttribute("aria-disabled", "true")
    await expect(link).toHaveAttribute("data-variant", "glass")
    // The section lives below the fold on the Default page — screenshot the
    // Stack wrapping the anchor rather than the viewport.
    await expect(link.locator("..")).toHaveScreenshot("button-aschild-disabled.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
    const urlBefore = page.url()
    // Hover + pointer press (force: the disabled surface is pointer-events:
    // none, so actionability would otherwise wait forever) — no pop, and the
    // href="#navigated" fragment must never land in the URL.
    await link.hover({ force: true })
    await link.click({ force: true })
    // A programmatic click bypasses pointer-events entirely and dispatches a
    // real activation into React — the handler itself must preventDefault.
    await link.evaluate((node) => (node as HTMLElement).click())
    expect(page.url()).toBe(urlBefore)
    expect(page.url()).not.toContain("#navigated")
    await expect(link).not.toHaveAttribute("data-pop")
    // Shape A: the disabled asChild root STAYS focusable.
    await link.focus()
    await expect(link).toBeFocused()
  })

  // The translucent variant has no SwiftUI buttonStyle analogue (spec.md §
  // Variants) and is kept out of the Styles demo-mirror grid, so it gets its
  // own exported story ID. Screenshot paired with a functional assertion
  // (data-variant renders) per the §9 baseline-plus-assertion rule.
  // Browser matrix (audit §6.9/§9): one representative visual state captured
  // on WebKit and Firefox in addition to Chromium — NOT a replacement for the
  // Chromium `@visual` matrix above, an engine-specific baseline alongside it
  // (own filename, own `{projectName}` snapshot folder — no existing baseline
  // is touched). Paired with the same functional assertion the Chromium
  // baseline carries (audit §9 baseline-plus-assertion rule).
  test("browser-matrix: enabled button renders (per-engine visual) @visual", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Enabled" })
    await expect(button).toBeVisible()
    await expect(button).toHaveScreenshot("button-browser-matrix-enabled.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 150,
    })
  })

  test("translucent variant renders (Translucent section)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 640, height: 480 })
    await page.goto(STORY)
    // Many buttons on the Default page are named "Button" — scope by the
    // variant attribute, which is unique to the Translucent section.
    const button = page.locator('button[data-variant="translucent"]')
    await button.scrollIntoViewIfNeeded()
    await expect(button).toHaveAttribute("data-variant", "translucent")
    await expect(button.locator("..")).toHaveScreenshot("button-translucent.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})

const CALLBACK_STORY = "/iframe.html?id=controls-button--callback-observations&viewMode=story"
const observations = async (page: import("@playwright/test").Page) =>
  JSON.parse(await page.getByTestId("button-observations").innerText()) as string[]
const presses = async (page: import("@playwright/test").Page) =>
  (await observations(page)).filter((event) => event.startsWith("press:") || event === "click")

test.describe("Button callback contract", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CALLBACK_STORY)
  })

  test("held pointer, boundaries, release and native activation remain separate", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    const button = page.getByRole("button", { name: "Probe button", exact: true })
    const box = await button.boundingBox()
    if (!box) throw new Error("Missing probe button bounds")
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await expect.poll(() => presses(page)).toEqual(["press:true"])
    await page.mouse.move(2, 2)
    await expect.poll(() => presses(page)).toEqual(["press:true", "press:false"])
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await expect.poll(() => presses(page)).toEqual(["press:true", "press:false", "press:true"])
    await page.mouse.up()
    await expect.poll(() => presses(page)).toEqual(["press:true", "press:false", "press:true", "press:false", "click"])
    expect(await button.evaluate((node) => node.hasAttribute("data-pop"))).toBe(true)
  })

  test("Space and Enter retain their native activation timing and repeat behavior", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    const button = page.getByRole("button", { name: "Probe button", exact: true })
    await button.focus()
    await page.keyboard.down("Space")
    expect(await presses(page)).toEqual(["press:true"])
    await page.keyboard.down("Space")
    expect(await presses(page)).toEqual(["press:true"])
    await page.keyboard.up("Space")
    await expect.poll(() => presses(page)).toEqual(["press:true", "press:false", "click"])
    await page
      .getByRole("button", { name: "Clear observations" })
      .evaluate((node) => (node as HTMLButtonElement).click())
    await page.keyboard.down("Enter")
    await expect.poll(() => presses(page)).toEqual(["press:true", "click"])
    await page.keyboard.up("Enter")
    expect(await presses(page)).toEqual(["press:true", "click", "press:false"])
  })

  for (const flag of ["Disable probe", "Load probe"]) {
    test(`cancels ${flag} interrupted holds after re-enabling`, { tag: "@browser-matrix" }, async ({ page }) => {
      const button = page.getByRole("button", { name: "Probe button", exact: true })
      await button.hover()
      await page.mouse.down()
      await page.getByLabel(flag).evaluate((node) => (node as HTMLInputElement).click())
      await expect.poll(() => presses(page)).toEqual(["press:true", "press:false"])
      await page.getByLabel(flag).evaluate((node) => (node as HTMLInputElement).click())
      await page.mouse.up()
      expect(await presses(page)).toEqual(["press:true", "press:false"])
      await button.click()
      await expect
        .poll(() => presses(page))
        .toEqual(["press:true", "press:false", "press:true", "press:false", "click"])
    })
  }

  test("anchors and slotted anchors keep Enter navigation; click cancellation keeps held observations", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    for (const name of ["Probe anchor", "Probe child"]) {
      await page
        .getByRole("button", { name: "Clear observations" })
        .evaluate((node) => (node as HTMLButtonElement).click())
      const link = page.getByRole("link", { name, exact: true })
      await link.focus()
      await page.keyboard.press("Space")
      expect(await presses(page)).toEqual([])
      await page.keyboard.press("Enter")
      await expect.poll(() => presses(page)).toEqual(["press:true", "click", "press:false"])
      expect(new URL(page.url()).hash).toBe("#destination")
    }
    await page.getByLabel("Cancel click").check()
    await page.getByRole("button", { name: "Clear observations" }).click()
    const button = page.getByRole("button", { name: "Probe button", exact: true })
    await button.click()
    expect(await presses(page)).toEqual(["press:true", "press:false", "click"])
    await expect(button).not.toHaveAttribute("data-pop")
  })

  test("programmatic clicks activate without a fabricated hold; right clicks never press", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    const button = page.getByRole("button", { name: "Probe button", exact: true })
    await button.evaluate((node) => (node as HTMLButtonElement).click())
    expect(await presses(page)).toEqual(["click"])
    await button.click({ button: "right" })
    expect(await presses(page)).toEqual(["click"])
  })
})

test("Button: interrupted Space hold cannot activate after loading is cleared", { tag: "@browser-matrix" }, async ({
  page,
}) => {
  await page.goto(CALLBACK_STORY)
  const button = page.getByRole("button", { name: "Probe button", exact: true })
  await button.focus()
  await page.keyboard.down("Space")
  await page.getByLabel("Load probe").evaluate((node) => (node as HTMLInputElement).click())
  await expect.poll(() => presses(page)).toEqual(["press:true", "press:false"])
  await page.getByLabel("Load probe").evaluate((node) => (node as HTMLInputElement).click())
  await page.keyboard.up("Space")
  expect(await presses(page)).toEqual(["press:true", "press:false"])
  await page.keyboard.press("Space")
  await expect.poll(() => presses(page)).toEqual(["press:true", "press:false", "press:true", "press:false", "click"])
})

test("Button: native touch cancellation balances press without hover or activation", {
  tag: "@browser-matrix",
}, async ({ page, browserName }) => {
  test.skip(
    browserName !== "chromium",
    "Native touchcancel is driven through Chromium CDP; WebKit/Firefox physical touch is not simulated.",
  )
  await page.goto(CALLBACK_STORY)
  const button = page.getByRole("button", { name: "Probe button", exact: true })
  const box = await button.boundingBox()
  if (!box) throw new Error("Missing probe bounds")
  const session = await page.context().newCDPSession(page)
  await session.send("Emulation.setTouchEmulationEnabled", { enabled: true })
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] })
  await expect.poll(() => observations(page)).toEqual(["press:true"])
  await session.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] })
  await expect.poll(() => observations(page)).toEqual(["press:true", "press:false"])
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] })
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await expect
    .poll(() => observations(page))
    .toEqual(["press:true", "press:false", "press:true", "press:false", "click"])
})
