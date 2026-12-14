/**
 * Shared Playwright helper asserting the A17 invariant: under
 * `forced-colors: active` (Windows High Contrast) a control's focus ring
 * survives as a real, system-painted `Highlight` outline (WCAG 2.4.7).
 *
 * Why it matters: forced-colors repaints the page in a fixed OS palette and
 * drops box-shadows, so a box-shadow-only ring vanishes and a custom-accent
 * outline loses its colour. styles.css restores a system `Highlight` outline in
 * an `@media (forced-colors: active)` block — but that block shipped verified
 * only at the CSS-source tier (styles-forced-colors.test.ts), never at render
 * tier. This helper is the rendered proof.
 *
 * ```ts
 * await page.goto(STORY)
 * await expectForcedColorsFocusRing(page, page.getByRole("switch").first())
 * // ring lives on an ancestor (e.g. the text-field shell via :focus-within):
 * await expectForcedColorsFocusRing(page, input, ".lq-text-field-shell")
 * ```
 *
 * @see docs/adr/0005-apple-hig-authoritative.md
 * @see packages/\@liquidify/react/src/styles.css — the forced-colors media block
 */
import { expect, type Locator, type Page } from "@playwright/test"

/**
 * Focus `focus` under emulated forced-colors and assert the focus ring host has
 * a non-`none` outline of positive width. `ringHostSelector`, when given, is
 * resolved via `el.closest(selector)` from the focused element, falling back to
 * `el.querySelector(selector)` — the ring may paint on an ancestor
 * (`.lq-text-field-shell:focus-within`, the segmented-control label's
 * `:has(:focus-visible)`) or on a descendant (Slider / Stepper focus their
 * rectangular layout root but draw the ring on the inner `.lq-slider-track` /
 * `.lq-stepper-capsule`); otherwise the ring host is the focused element itself.
 */
export async function expectForcedColorsFocusRing(
  page: Page,
  focus: Locator,
  ringHostSelector?: string,
  keyboardKey = "Tab",
): Promise<void> {
  await page.emulateMedia({ forcedColors: "active" })
  // A real keypress sets keyboard modality, so the subsequent programmatic
  // focus still matches :focus-visible (Blink resolves :focus-visible on
  // scripted focus when the last interaction was a keypress).
  // Menus dismiss on Tab; use a roving key to establish keyboard modality there.
  await page.keyboard.press(keyboardKey)
  await focus.focus()
  await expect(focus).toBeFocused()
  // Popup rows project their outline outside the clipped scrollport.
  if (await focus.evaluate((el) => el.matches(".lq-popup-content .lq-menu-row"))) {
    const projected = page.locator(".lq-menu-focus-ring:visible")
    await expect(projected).toHaveCSS("outline-style", "solid")
    await expect
      .poll(() => projected.evaluate((el) => Number.parseFloat(getComputedStyle(el).outlineWidth)))
      .toBeGreaterThan(0)
    return
  }
  const ring = await focus.evaluate((el, sel) => {
    const host = sel
      ? ((el.closest(sel) as HTMLElement | null) ?? (el.querySelector(sel) as HTMLElement | null) ?? el)
      : el
    const s = getComputedStyle(host)
    return { style: s.outlineStyle, width: Number.parseFloat(s.outlineWidth) || 0 }
  }, ringHostSelector)
  expect(ring.style, "outline-style under forced-colors").not.toBe("none")
  expect(ring.width, "outline-width under forced-colors").toBeGreaterThan(0)
}
