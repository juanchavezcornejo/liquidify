/**
 * Shared axe-core helper for component e2e specs, implementing the
 * ADR-0005 policy: Apple HIG values are authoritative, so axe
 * `color-contrast` violations on tokenised surfaces warn but never block.
 * Every other a11y rule still blocks.
 *
 * Use this helper in component `*.e2e.spec.ts` files instead of calling
 * `AxeBuilder` directly:
 *
 * ```ts
 * const blocking = await runAxeWithHigPolicy(page, "button")
 * expect(blocking).toEqual([])
 * ```
 *
 * The function returns only the violations that should block the gate.
 * It logs every warn-only violation to `process.stderr` with the
 * `[axe · HIG-warn]` prefix so CI surfaces them without failing.
 *
 * @see docs/adr/0005-apple-hig-authoritative.md
 */
import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import type { Result } from "axe-core"

/**
 * axe rule IDs whose violations the HIG-authoritative policy demotes to
 * warnings. Contrast checks are warn-only because the shipped HIG system
 * colors (systemBlue / systemRed / …) intentionally do not meet WCAG AA
 * 4.5:1 at body size; consumers needing AA-strict palettes override the
 * relevant tokens.
 */
const HIG_WARN_ONLY_RULES: ReadonlySet<string> = new Set(["color-contrast", "color-contrast-enhanced"])

/**
 * Run axe over `selector` on `page` and return only the blocking
 * violations per ADR-0005. Warn-only violations are written to stderr
 * via `console.warn` but never returned.
 */
export async function runAxeWithHigPolicy(page: Page, selector: string): Promise<Result[]> {
  // The Storybook story renders into #storybook-root a tick AFTER `load` (the
  // preview channel mounts the component asynchronously), so a scan fired
  // straight after page.goto races the mount and axe throws "No elements found
  // for include in page Context". Wait for the scan root to attach first.
  await page.locator(selector).first().waitFor({ state: "attached" })
  const results = await new AxeBuilder({ page }).include(selector).analyze()
  const blocking: Result[] = []
  for (const v of results.violations) {
    if (HIG_WARN_ONLY_RULES.has(v.id)) {
      // stderr (not console.*) so no_debug_statements stays happy; the
      // warning surface is the documented contract (ADR-0005).
      process.stderr.write(
        `[axe · HIG-warn] ${v.id} (${v.nodes.length} node${v.nodes.length === 1 ? "" : "s"}): ${v.description}\n`,
      )
    } else {
      blocking.push(v)
    }
  }
  return blocking
}
