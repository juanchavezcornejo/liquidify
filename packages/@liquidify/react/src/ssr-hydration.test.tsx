/**
 * SSR hydration harness · LQ-70B B18, extended by the StrictMode/SSR harness
 * cluster (audit 2026-07 §14 Phase 2 item 8, §9 "every controlled component
 * … StrictMode, SSR").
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
 * "useLayoutEffect does nothing on the server" notice (expected for the
 * engine's post-mount var writes — the FOUC of L45, not a mismatch) is
 * intentionally not matched.
 *
 * The second half of this file runs the shared foundations — `Slot`,
 * `Overlay`, `Popup`, `Presence`, and a `useControllableState` consumer —
 * through the two reusable harnesses under `test-utils/`: the StrictMode
 * teardown harness (no leaked timer/listener/observer/capture survives an
 * unmount, including React 19's dev double-invoke) and the SSR harness (no
 * hydration mismatch). These are the primitives every component composes, so
 * a leak or mismatch here would otherwise resurface once, differently, in
 * every consumer.
 */
import { act } from "react"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Toggle } from "./components/toggle/toggle"
import { Overlay } from "./shared/overlay"
import { Popup } from "./shared/popup"
import { Presence } from "./shared/presence"
import { Slot } from "./shared/slot"
import { useControllableState } from "./shared/use-controllable-state"
import { renderSsrAndHydrate } from "./test-utils/ssr-harness"
import { assertNoLeaks, renderStrictModeTeardown } from "./test-utils/strictmode-teardown"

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

// ---------------------------------------------------------------------------
// A tiny consumer of `useControllableState` — the same shape every triad
// (Toggle's `checked`, Slider's `value`, DisclosureGroup's `expanded`) wraps
// around this hook. Exercising the hook directly through both harnesses
// proves the primitive itself, independent of any one component's markup.
// ---------------------------------------------------------------------------
function ControllableCounter(props: {
  readonly value?: number
  readonly defaultValue?: number
  readonly onChange?: (next: number) => void
}) {
  const [count, setCount] = useControllableState<number>({
    value: props.value,
    defaultValue: props.defaultValue ?? 0,
    onChange: props.onChange,
    componentName: "ControllableCounter",
    propName: "value",
  })
  return (
    <button type="button" onClick={() => setCount((c) => c + 1)} data-count={count}>
      {count}
    </button>
  )
}

describe("Shared foundations — StrictMode teardown", () => {
  it("Slot leaves no leaked listeners/timers/observers/captures after unmount", () => {
    assertNoLeaks(
      renderStrictModeTeardown(
        <Slot aria-label="slotted">
          <button type="button">press</button>
        </Slot>,
      ),
    )
  })

  it("Overlay (closed) leaves no leaked listeners/timers/observers/captures after unmount", () => {
    assertNoLeaks(
      renderStrictModeTeardown(
        <Overlay>
          <p>body</p>
        </Overlay>,
      ),
    )
  })

  it("Overlay (open) leaves no leaked listeners/timers/observers/captures after unmount", () => {
    assertNoLeaks(
      renderStrictModeTeardown(
        <Overlay defaultOpen>
          <p>body</p>
        </Overlay>,
      ),
    )
  })

  it("Popup (open) leaves no leaked listeners/timers/observers/captures after unmount", () => {
    assertNoLeaks(
      renderStrictModeTeardown(
        <Popup defaultOpen>
          <Popup.Trigger>Show actions</Popup.Trigger>
          <Popup.Content role="menu" aria-label="Actions">
            <button type="button">Take Photo</button>
          </Popup.Content>
        </Popup>,
      ),
    )
  })

  it("Presence leaves no leaked listeners/timers/observers/captures after unmount", () => {
    assertNoLeaks(
      renderStrictModeTeardown(
        <Presence present>
          <div>panel</div>
        </Presence>,
      ),
    )
  })

  it("a useControllableState consumer leaves no leaked listeners/timers/observers/captures after unmount", () => {
    assertNoLeaks(renderStrictModeTeardown(<ControllableCounter defaultValue={0} />))
  })
})

describe("Shared foundations — SSR", () => {
  it("Slot hydrates with no server/client mismatch", () => {
    const result = renderSsrAndHydrate(
      <Slot aria-label="slotted">
        <button type="button">press</button>
      </Slot>,
    )
    try {
      expect(result.html).toContain("<button")
      expect(result.mismatches).toEqual([])
    } finally {
      result.unmount()
    }
  })

  it("a closed Overlay hydrates with no server/client mismatch", () => {
    const result = renderSsrAndHydrate(
      <Overlay>
        <p>body</p>
      </Overlay>,
    )
    try {
      expect(result.mismatches).toEqual([])
    } finally {
      result.unmount()
    }
  })

  it("a useControllableState consumer hydrates with no server/client mismatch", () => {
    const result = renderSsrAndHydrate(<ControllableCounter defaultValue={2} />)
    try {
      expect(result.html).toContain('data-count="2"')
      expect(result.mismatches).toEqual([])
    } finally {
      result.unmount()
    }
  })
})
