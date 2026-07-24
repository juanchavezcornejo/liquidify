/**
 * SSR render harness (audit 2026-07 §14 Phase 2 item 8, §9 "Every controlled
 * component: … SSR").
 *
 * Factors the `renderToString` → `hydrateRoot` → assert-no-mismatch sequence
 * out of `ssr-hydration.test.tsx` (LQ-70B B18) into a reusable helper so every
 * shared primitive's suite — and every future component suite — can assert
 * the same "hydration-safe by construction" property with one call instead of
 * re-deriving the `act()`/console-spy plumbing per test:
 *
 * ```ts
 * import { renderSsrAndHydrate } from "../../test-utils/ssr-harness"
 *
 * it("hydrates with no server/client mismatch", () => {
 *   const { html, mismatches, unmount } = renderSsrAndHydrate(<Toggle aria-label="Wi-Fi" />)
 *   expect(html).toContain('role="switch"')
 *   expect(mismatches).toEqual([])
 *   unmount()
 * })
 * ```
 *
 * Only true hydration-mismatch diagnostics are reported; the benign
 * "useLayoutEffect does nothing on the server" notice (expected for the
 * engine's post-mount var writes) is intentionally not matched — see
 * `HYDRATION_MISMATCH_RE`.
 *
 * @see packages/\@liquidify/react/src/ssr-hydration.test.tsx
 */
import { act, type ReactElement } from "react"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { vi } from "vitest"

const HYDRATION_MISMATCH_RE =
  /hydrat|did not match|server rendered|server HTML|text content does not match|tree doesn't match/i

/** Result of {@link renderSsrAndHydrate}. */
export interface SsrHydrationResult {
  /** The server-rendered markup (`renderToString` output). */
  readonly html: string
  /** Console-error lines matching {@link HYDRATION_MISMATCH_RE}. Empty means clean hydration. */
  readonly mismatches: string[]
  /** Every captured `console.error` line, mismatch or not — for ad hoc assertions. */
  readonly consoleErrors: string[]
  /** The live container the tree hydrated into. */
  readonly container: HTMLElement
  /** Unmounts the hydrated root and removes the container from `document.body`. */
  readonly unmount: () => void
}

/**
 * Server-render `ui`, mount the markup into a detached container appended to
 * `document.body`, hydrate it, and report any hydration-mismatch diagnostics.
 * `IS_REACT_ACT_ENVIRONMENT` is set for the duration so `hydrateRoot` inside
 * `act()` does not warn.
 */
export function renderSsrAndHydrate(ui: ReactElement): SsrHydrationResult {
  const globalWithActFlag = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  const previousActFlag = globalWithActFlag.IS_REACT_ACT_ENVIRONMENT
  globalWithActFlag.IS_REACT_ACT_ENVIRONMENT = true

  const consoleErrors: string[] = []
  const errorSpy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    consoleErrors.push(args.map(String).join(" "))
  })

  const html = renderToString(ui)

  const container = document.createElement("div")
  container.innerHTML = html
  document.body.appendChild(container)

  let root!: Root
  act(() => {
    root = hydrateRoot(container, ui)
  })

  errorSpy.mockRestore()
  globalWithActFlag.IS_REACT_ACT_ENVIRONMENT = previousActFlag

  const mismatches = consoleErrors.filter((line) => HYDRATION_MISMATCH_RE.test(line))

  return {
    html,
    mismatches,
    consoleErrors,
    container,
    unmount: () => {
      act(() => {
        root.unmount()
      })
      container.remove()
    },
  }
}
