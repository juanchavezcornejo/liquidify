/**
 * SSR hydration harness · LQ-70B B18.
 *
 * `renderToString` → `hydrateRoot` a representative engine-heavy component
 * (Toggle — it exercises `useGlass` / `useLiquidLens`) and assert React reports
 * no server/client markup mismatch. The library's "hydration-safe by
 * construction" property was, until now, discipline-only (assessment L48): no
 * test exercised the actual `renderToString → hydrateRoot` path. A regression
 * that diverged the server and client first render — a module-scope DOM read, or
 * an effect that changed the initial markup — would have shipped invisibly. This
 * makes that path a regression-guarded assertion.
 *
 * Only true hydration-mismatch diagnostics fail the test; the benign
 * "useLayoutEffect does nothing on the server" notice (expected for the engine's
 * post-mount var writes — the FOUC of L45, not a mismatch) is intentionally not
 * matched.
 */
import { act } from "react"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Toggle } from "./components/toggle/toggle"

const HYDRATION_MISMATCH_RE =
  /hydrat|did not match|server rendered|server HTML|text content does not match|tree doesn't match/i

describe("SSR hydration", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.restoreAllMocks()
  })

  it("hydrates Toggle with no server/client mismatch", () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

    const errors: string[] = []
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      errors.push(args.map(String).join(" "))
    })

    const ui = <Toggle aria-label="Wi-Fi" defaultChecked />
    const html = renderToString(ui)
    expect(html).toContain('role="switch"')

    const container = document.createElement("div")
    container.innerHTML = html
    document.body.appendChild(container)

    let root!: ReturnType<typeof hydrateRoot>
    act(() => {
      root = hydrateRoot(container, ui)
    })
    act(() => {
      root.unmount()
    })

    const mismatches = errors.filter((e) => HYDRATION_MISMATCH_RE.test(e))
    expect(mismatches).toEqual([])
  })
})
