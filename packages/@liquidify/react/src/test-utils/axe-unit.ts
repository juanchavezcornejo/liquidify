/**
 * Shared axe-core helper for component UNIT (jsdom) tests — the unit-tier twin
 * of {@link runAxeWithHigPolicy} (src/test-utils/axe.ts). It applies the same
 * ADR-0005 policy: Apple HIG values are authoritative, so axe `color-contrast`
 * violations on tokenised surfaces warn but never block; every other a11y rule
 * still blocks.
 *
 * Why a second helper instead of reusing the e2e one: that twin imports
 * `\@axe-core/playwright` and needs a live `Page`. This one drives `axe-core`
 * directly against a jsdom container, so a `render()` from `\@testing-library`
 * can assert a11y at unit tier with no browser:
 *
 * ```ts
 * const { container } = render(<Toggle aria-label="Wi-Fi" />)
 * expect(await runAxeUnit(container)).toEqual([])
 * ```
 *
 * jsdom has no layout engine, so axe's `color-contrast` rule INCOMPLETES (it
 * no-ops) rather than firing — the contrast deficit is caught at the e2e tier,
 * not here. The HIG demotion is kept regardless so the two tiers share one
 * policy and this helper stays correct if jsdom ever gains layout. Warn-only
 * violations go to `process.stderr` (never `console.*`, which `no_debug_statements`
 * bans) so CI surfaces them without failing — the same contract as the e2e twin.
 *
 * @see docs/adr/0005-apple-hig-authoritative.md
 * @see packages/\@liquidify/react/src/test-utils/axe.ts — the e2e twin
 */
import axe, { type ElementContext, type Result } from "axe-core"

/**
 * axe rule IDs whose violations the HIG-authoritative policy demotes to
 * warnings — the shipped HIG system colors intentionally do not meet WCAG AA
 * 4.5:1 at body size (ADR-0005). Kept identical to the e2e twin's set.
 */
const HIG_WARN_ONLY_RULES: ReadonlySet<string> = new Set(["color-contrast", "color-contrast-enhanced"])

/**
 * Run axe over `container` and return only the blocking violations per
 * ADR-0005. Warn-only violations are written to stderr with the
 * `[axe · HIG-warn]` prefix but never returned.
 */
export async function runAxeUnit(container: Element): Promise<Result[]> {
  const results = await axe.run(container as ElementContext)
  const blocking: Result[] = []
  for (const v of results.violations) {
    if (HIG_WARN_ONLY_RULES.has(v.id)) {
      process.stderr.write(
        `[axe · HIG-warn] ${v.id} (${v.nodes.length} node${v.nodes.length === 1 ? "" : "s"}): ${v.description}\n`,
      )
    } else {
      blocking.push(v)
    }
  }
  return blocking
}
