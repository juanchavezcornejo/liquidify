/**
 * nested_overlay_isolation — the browser-stage gate for the shared Overlay's
 * hide-others contract (audit §12 gate table / P0.B5 / §16.10).
 *
 * The jsdom unit suites (`hide-others.test.ts`, `overlay.test.tsx` §6c) verify
 * the attribute round-trips, but jsdom treats `inert` as a bare attribute —
 * only a real browser proves the background actually becomes non-interactive
 * (focus is refused) and interactive again after restore, and that focus
 * returns to the invoker. This spec drives the `Internal/Overlay` isolation
 * fixture across browser engines:
 *
 * - **Pre-existing state restores exactly.** `<body>` children injected with
 *   `inert`, `aria-hidden="false"`, or nothing are all stamped hidden while a
 *   modal overlay is open, and each gets its exact pre-open snapshot back on
 *   close (`aria-hidden="false"` comes back as `"false"`, not removal).
 * - **Nested overlays never undo each other.** With A and B stacked, closing
 *   B keeps the page isolated for A; only the FINAL release restores. Neither
 *   live overlay's portal root is ever stamped inert.
 * - **Real interactivity + focus restore.** A background button refuses focus
 *   while isolated, accepts it again after the final close, and focus returns
 *   to the invoking trigger at each level of the stack.
 */
import { expect, type Page, test } from "@playwright/test"

const STORY = "/iframe.html?id=internal-overlay--isolation&viewMode=story"

const OVERLAY_A = ".fixture-overlay-a"
const OVERLAY_B = ".fixture-overlay-b"

/** Inject `<body>` siblings carrying every pre-open attribute shape. */
const injectSiblings = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    const preInert = document.createElement("div")
    preInert.id = "pre-inert"
    preInert.setAttribute("inert", "")

    const preHiddenFalse = document.createElement("div")
    preHiddenFalse.id = "pre-hidden-false"
    preHiddenFalse.setAttribute("aria-hidden", "false")

    const plain = document.createElement("div")
    plain.id = "plain"
    const button = document.createElement("button")
    button.id = "plain-button"
    button.textContent = "background button"
    plain.append(button)

    document.body.append(preInert, preHiddenFalse, plain)
  })
}

/** Whether `#plain-button` accepts focus (refused inside an inert subtree). */
const plainButtonAcceptsFocus = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const button = document.getElementById("plain-button")
    if (button === null) return false
    button.focus()
    return document.activeElement === button
  })

/** Assert every injected sibling + the story root is hidden from the page. */
const expectBackgroundIsolated = async (page: Page): Promise<void> => {
  for (const id of ["#pre-inert", "#pre-hidden-false", "#plain"]) {
    await expect(page.locator(id)).toHaveAttribute("inert", "")
    await expect(page.locator(id)).toHaveAttribute("aria-hidden", "true")
  }
  await expect(page.locator("#storybook-root")).toHaveAttribute("inert", "")
  expect(await plainButtonAcceptsFocus(page)).toBe(false)
}

/** Assert every injected sibling carries exactly its pre-open snapshot. */
const expectBackgroundRestored = async (page: Page): Promise<void> => {
  await expect(page.locator("#pre-inert")).toHaveAttribute("inert", "")
  await expect(page.locator("#pre-inert")).not.toHaveAttribute("aria-hidden")
  await expect(page.locator("#pre-hidden-false")).not.toHaveAttribute("inert")
  await expect(page.locator("#pre-hidden-false")).toHaveAttribute("aria-hidden", "false")
  await expect(page.locator("#plain")).not.toHaveAttribute("inert")
  await expect(page.locator("#plain")).not.toHaveAttribute("aria-hidden")
  await expect(page.locator("#storybook-root")).not.toHaveAttribute("inert")
  expect(await plainButtonAcceptsFocus(page)).toBe(true)
}

test.describe("nested_overlay_isolation", { tag: "@browser-matrix" }, () => {
  test.beforeEach(async ({ page }) => {
    // No exit animation: release + unmount land immediately on close, so the
    // exiting overlay never lingers as an unowned <body> child mid-assertion.
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    await injectSiblings(page)
  })

  test("a scrim click keeps focus on the original invoker", async ({ page }) => {
    await page.getByRole("button", { name: "Open A" }).press("Enter")
    const trigger = page.getByRole("button", { name: "Open B" })
    await trigger.press("Enter")
    const overlay = page.locator(OVERLAY_B)
    await expect(overlay).toBeVisible()
    await page.mouse.click(8, 8)
    await expect(overlay).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test("pre-existing inert/aria-hidden body children restore exactly after close", async ({ page }) => {
    // Keyboard activation gives every engine an actual focus-restoration target.
    await page.getByRole("button", { name: "Open A" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.locator(OVERLAY_A)).toBeVisible()
    await expectBackgroundIsolated(page)
    await expect(page.locator(OVERLAY_A)).not.toHaveAttribute("inert")

    await page.getByRole("button", { name: "Close A" }).click()
    await expect(page.locator(OVERLAY_A)).toHaveCount(0)
    // Focus restore FIRST — the interactivity probe inside
    // expectBackgroundRestored moves focus to the background button.
    await expect(page.getByRole("button", { name: "Open A" })).toBeFocused()
    await expectBackgroundRestored(page)
  })

  test("nested overlays: closing the inner one keeps the outer one isolated", async ({ page }) => {
    // Keyboard activation gives every engine an actual focus-restoration target.
    await page.getByRole("button", { name: "Open A" }).focus()
    await page.keyboard.press("Enter")
    await page.getByRole("button", { name: "Open B" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.locator(OVERLAY_B)).toBeVisible()

    // Both live portal roots stay interactive; the page stays hidden.
    await expectBackgroundIsolated(page)
    await expect(page.locator(OVERLAY_A)).not.toHaveAttribute("inert")
    await expect(page.locator(OVERLAY_B)).not.toHaveAttribute("inert")

    // Inner release must NOT restore — A is still modal.
    await page.getByRole("button", { name: "Close B" }).click()
    await expect(page.locator(OVERLAY_B)).toHaveCount(0)
    await expectBackgroundIsolated(page)
    await expect(page.locator(OVERLAY_A)).not.toHaveAttribute("inert")
    await expect(page.getByRole("button", { name: "Open B" })).toBeFocused()

    // Final release restores the exact pre-open snapshot. Focus restore is
    // asserted FIRST — the interactivity probe inside
    // expectBackgroundRestored moves focus to the background button.
    await page.getByRole("button", { name: "Close A" }).click()
    await expect(page.locator(OVERLAY_A)).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Open A" })).toBeFocused()
    await expectBackgroundRestored(page)
  })

  test("Escape closes only the dismissible inner overlay, never the blocking outer one", async ({ page }) => {
    // Keyboard activation gives every engine an actual focus-restoration target.
    await page.getByRole("button", { name: "Open A" }).focus()
    await page.keyboard.press("Enter")
    await page.getByRole("button", { name: "Open B" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.locator(OVERLAY_B)).toBeVisible()

    await page.keyboard.press("Escape")
    await expect(page.locator(OVERLAY_B)).toHaveCount(0)
    await expect(page.locator(OVERLAY_A)).toBeVisible()
    await expectBackgroundIsolated(page)
  })
})
