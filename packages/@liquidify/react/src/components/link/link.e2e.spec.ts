/**
 * Link e2e + a11y + screenshot matrix — LQ-721.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the DOM-root contract (Link ALWAYS renders a native `<a>`, never a
 * `<button>` element — the inline surface is a bare `.lq-link` anchor, the glass
 * variants are the composed Button merged onto the `<a>`), keyboard
 * focusability, an axe accessibility scan across both surfaces, the
 * forced-colors focus ring, and screenshot baselines across the viewport matrix
 * declared in spec.md ## Platforms.
 *
 * Navigation itself is not driven here (activating a real anchor would leave the
 * page); the unit tier asserts `onClick`/`onPress` firing without an implicit
 * `preventDefault()`.
 *
 * Browser matrix (audit §6.9/§9): the DOM-root/focus/press/axe/forced-colors/
 * underline/focus-ring behavior tests below are tagged `@browser-matrix`
 * (playwright.config wires that tag into the `visual-webkit` and
 * `visual-firefox` projects too, in addition to the default `visual`/Chromium
 * project) so the behavioral contract is proven on all three engines. The
 * screenshot baselines stay `@visual`-only (Chromium) per the existing gate;
 * one representative per-engine visual state is added separately, tagged
 * `@safari`/`@firefox`, with its own engine-specific baseline.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-link--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Link", () => {
  test("always renders a native <a>, never a <button> element", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    // Inline surface — the default: a .lq-link anchor flowing inside a <Text>.
    const inline = page.getByRole("link", { name: "documentation" }).first()
    await expect(inline).toBeVisible()
    expect(await inline.evaluate((el) => el.tagName)).toBe("A")
    expect(await inline.evaluate((el) => el.classList.contains("lq-link"))).toBe(true)
    // Glass surface — the composed Button merged onto an <a>.
    const glass = page.getByRole("link", { name: "Visit" }).first()
    expect(await glass.evaluate((el) => el.tagName)).toBe("A")
    expect(await glass.evaluate((el) => el.classList.contains("lq-button"))).toBe(true)
    // Every Link in the Default story navigates (each has an href), so every
    // Link surface (inline `.lq-link` + glass `.lq-button`) is an <a>. (A glass
    // Link with no href would be a native <button> — that action shape is
    // covered by the unit tier; the story only exercises navigations.)
    const linkTags = await page.locator(".lq-link, .lq-button").evaluateAll((els) => els.map((el) => el.tagName))
    expect(linkTags.length).toBeGreaterThan(0)
    expect(linkTags.every((tag) => tag === "A")).toBe(true)
  })

  test("is focusable via keyboard on both surfaces", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const inline = page.getByRole("link", { name: "documentation" }).first()
    await inline.focus()
    await expect(inline).toBeFocused()
    const glass = page.getByRole("link", { name: "Visit" }).first()
    await glass.focus()
    await expect(glass).toBeFocused()
  })

  test("pressed: the glass surface fades toward transparent while held (clear fade)", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const link = page.getByRole("link", { name: "Visit" }).first()
    const restColor = await link.evaluate((el) => getComputedStyle(el).backgroundColor)
    const box = await link.boundingBox()
    if (!box) throw new Error("Visit link has no bounding box")
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    const pressedColor = await link.evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.mouse.up()
    expect(pressedColor).not.toBe(restColor)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    // Per ADR-0005, color-contrast violations on HIG-tokenised surfaces warn but
    // do not block; every other a11y rule still blocks. Scan both surfaces.
    expect(await runAxeWithHigPolicy(page, ".lq-text")).toEqual([])
    expect(await runAxeWithHigPolicy(page, ".lq-button")).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("link", { name: "Visit" }).first())
  })

  test("only the inline surface underlines — glass links never do", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    // Glass (button) variant: no underline, resting or hovered.
    const glass = page.getByRole("link", { name: "Visit" }).first()
    expect(await glass.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("none")
    await glass.hover()
    expect(await glass.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("none")
    // Inline surface: underlined at rest AND on hover (the persistent text-link affordance).
    const inline = page.getByRole("link", { name: "documentation" }).first()
    expect(await inline.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("underline")
    await inline.hover()
    expect(await inline.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("underline")
  })

  test("inline focus-ring colour is dynamic — tracks the tint, not the static accent (the glass-ring model)", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    // The inline surface feeds the shared focus ring `--lq-focus-ring-color` from
    // its own tint (exactly as `.lq-button` feeds `--lq-button-ring`), so a tinted
    // inline link rings in its tint rather than the fixed system accent.
    const readRing = (name: string) =>
      page
        .getByRole("link", { name })
        .first()
        .evaluate((el) => getComputedStyle(el).getPropertyValue("--lq-focus-ring-color").trim())
    const accentRing = await readRing("documentation") // untinted → resolves to the accent fallback
    const pinkRing = await readRing("API reference") // tint="pink" → resolves to the pink tint
    expect(accentRing).not.toBe("") // the inline surface sets the ring token (not inherited/empty)
    expect(pinkRing).not.toBe(accentRing) // ring colour follows the tint axis
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Capture the full viewport so the matrix produces 5 visually distinct
      // baselines. Reduced motion removes hover/press timing as a variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("link", { name: "Visit" }).first().waitFor()
      await expect(page).toHaveScreenshot(`link-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state visual baselines (state_baselines gate) — the focused ring and the
  // external twin, captured from the Default story's own sections.
  test("state baseline: focused", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const link = page.getByRole("link", { name: "Visit" }).first()
    await link.focus()
    await expect(link).toBeFocused()
    await expect(link).toHaveScreenshot("link-focused.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("state baseline: disabled", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const link = page.getByRole("link", { name: "Disabled" })
    await link.scrollIntoViewIfNeeded()
    // Functional assertions FIRST (audit §9: a baseline paired with a
    // functional assertion, never a screenshot alone) — the [P2-audit] fix:
    // the glass-navigation anchor now dims + hard-suppresses via the same
    // `data-disabled` Button's own asChild handling stamps, and click does not
    // navigate.
    await expect(link).toHaveAttribute("aria-disabled", "true")
    await expect(link).toHaveAttribute("data-disabled")
    const clickEvent = await link.evaluate((el) => {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true })
      el.dispatchEvent(event)
      return { defaultPrevented: event.defaultPrevented }
    })
    expect(clickEvent.defaultPrevented).toBe(true)
    await expect(link).toHaveScreenshot("link-disabled.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // T19 — motion-suppression regression guard: hover + press on the disabled
  // glass anchor produce no transform/scale change (the [P2-audit] fix — CSS
  // `[data-disabled] { pointer-events: none }` now applies because Button
  // actually receives `disabled`).
  test("disabled glass anchor: hover + press produce no transform change", { tag: "@visual" }, async ({ page }) => {
    await page.goto(STORY)
    const link = page.getByRole("link", { name: "Disabled" })
    await link.scrollIntoViewIfNeeded()
    const restTransform = await link.evaluate((el) => getComputedStyle(el).transform)
    const box = await link.boundingBox()
    if (!box) throw new Error("Disabled link has no bounding box")
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    const hoverTransform = await link.evaluate((el) => getComputedStyle(el).transform)
    await page.mouse.down()
    const pressTransform = await link.evaluate((el) => getComputedStyle(el).transform)
    await page.mouse.up()
    expect(hoverTransform).toBe(restTransform)
    expect(pressTransform).toBe(restTransform)
    // The glass click "pop" (data-pop) must not fire on a disabled anchor.
    expect(await link.evaluate((el) => el.hasAttribute("data-pop"))).toBe(false)
  })

  test("state baseline: external (target=_blank)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const link = page.getByRole("link", { name: "new tab (opens in new tab)" })
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(link).toHaveAttribute("rel", "noopener noreferrer")
    await expect(link).toHaveScreenshot("link-external.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // The Tint palette section lives below the fold; screenshot its row directly
  // so visual regression covers the 13-tint prominent "Visit" sweep.
  test("tint palette (Tint palette section)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(STORY)
    const heading = page.getByText("Tint palette", { exact: true })
    await heading.scrollIntoViewIfNeeded()
    await expect(heading.locator("..")).toHaveScreenshot("link-tint-palette.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // Browser matrix (audit §6.9/§9): one representative visual state captured
  // on WebKit and Firefox in addition to Chromium — an engine-specific
  // baseline alongside the Chromium `@visual` matrix above (own filename, own
  // `{projectName}` snapshot folder), paired with the same functional
  // assertion the Chromium "always renders a native <a>" test carries.
  test("browser-matrix: glass link renders as a native <a> (per-engine visual) @visual", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const link = page.getByRole("link", { name: "Visit" }).first()
    expect(await link.evaluate((el) => el.tagName)).toBe("A")
    await expect(link).toHaveScreenshot("link-browser-matrix-visit.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 150,
    })
  })
})
