import { act, cleanup, fireEvent, render } from "@testing-library/react"
import "@testing-library/jest-dom/vitest"
import { createRef, type HTMLAttributes, type Ref, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GlassMorphGroup, GlassMorphItem } from "./GlassMorphGroup"
import { GlassMorphBoundary, useGlassMorphSurface } from "./morph-context"

function TestSurface({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useGlassMorphSurface<HTMLDivElement>()
  return (
    <div {...props} ref={ref}>
      <GlassMorphBoundary>{children}</GlassMorphBoundary>
    </div>
  )
}

const clock = vi.hoisted(() => ({ callbacks: new Set<(dt: number) => void>() }))
vi.mock("./index", async (original) => ({
  ...(await original<typeof import("./index")>()),
  getSharedScheduler: () => ({
    subscribe: (cb: (dt: number) => void) => {
      clock.callbacks.add(cb)
      return () => clock.callbacks.delete(cb)
    },
  }),
}))
let offset = 80
let compact = false
let reduced = false
let mediaChanged: () => void
function Fixture({ version = 0, animated = true }) {
  return (
    <GlassMorphGroup transitionKey={version} animated={animated}>
      <GlassMorphItem morphId="one">
        <button type="button">One</button>
      </GlassMorphItem>
      <GlassMorphItem morphId="two">
        <button type="button">Two</button>
      </GlassMorphItem>
      <GlassMorphItem morphId="compact">
        <button type="button">Expand</button>
      </GlassMorphItem>
    </GlassMorphGroup>
  )
}
beforeEach(() => {
  offset = 80
  compact = false
  reduced = false
  clock.callbacks.clear()
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return reduced
    },
    addEventListener: (_: string, cb: () => void) => {
      mediaChanged = cb
    },
    removeEventListener: vi.fn(),
  }))
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const id = this.dataset.glassMorphItem
    const hidden = id === "compact" ? !compact : compact && !!id
    return { x: id === "two" ? offset : 0, y: 0, width: hidden ? 0 : id ? 44 : 240, height: hidden ? 0 : 44 } as DOMRect
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const settle = () =>
  act(() => {
    for (let n = 0; n < 300 && clock.callbacks.size; n++) for (const cb of [...clock.callbacks]) cb(1 / 60)
  })

describe("GlassMorphGroup", () => {
  it("lets an owner suppress focus recovery for a closing item", () => {
    const element = (present: boolean, restoreFocus: boolean) => (
      <GlassMorphGroup animated={false}>
        <GlassMorphItem morphId="one">
          <button type="button">Owner trigger</button>
        </GlassMorphItem>
        <GlassMorphItem morphId="two" present={present} sourceId="one" keepMounted restoreFocus={restoreFocus}>
          <input aria-label="Owner draft" defaultValue="draft" />
        </GlassMorphItem>
      </GlassMorphGroup>
    )
    const view = render(element(true, true))
    view.getByRole("textbox").focus()
    const focus = vi.spyOn(view.getByText("Owner trigger"), "focus")
    view.rerender(element(false, false))
    expect(focus).not.toHaveBeenCalled()
    expect(view.getByText("Owner trigger")).not.toHaveAttribute("restoreFocus")
  })

  it("retains an exiting input until settlement, recovers focus, and preserves its node and selection", async () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Fields({ open }: { open: boolean }) {
      return (
        <GlassMorphGroup>
          <GlassMorphItem morphId="one">
            <button type="button">Trigger</button>
          </GlassMorphItem>
          <GlassMorphItem morphId="two" present={open} sourceId="one" keepMounted>
            <input aria-label="Query" defaultValue="draft" />
          </GlassMorphItem>
        </GlassMorphGroup>
      )
    }
    const view = render(
      <StrictMode>
        <Fields open />
      </StrictMode>,
    )
    const input = view.getByRole("textbox") as HTMLInputElement
    fireEvent.change(input, { target: { value: "saved draft" } })
    input.focus()
    input.setSelectionRange(2, 5)
    view.rerender(
      <StrictMode>
        <Fields open={false} />
      </StrictMode>,
    )
    await act(async () => {})
    expect(document.activeElement).toBe(view.getByText("Trigger"))
    expect(input.closest("[data-glass-morph-item]")).toHaveAttribute("inert")
    expect(input.closest("[data-glass-morph-item]")).not.toHaveAttribute("hidden")
    settle()
    await act(async () => {})
    expect(input.closest("[data-glass-morph-item]")).toHaveAttribute("hidden")
    view.rerender(
      <StrictMode>
        <Fields open />
      </StrictMode>,
    )
    await act(async () => {})
    settle()
    expect(view.getByRole("textbox")).toBe(input)
    expect(input.value).toBe("saved draft")
    expect(input.selectionStart).toBe(2)
    expect(input.selectionEnd).toBe(5)
    expect(document.activeElement).toBe(view.getByText("Trigger"))
  })
  it("unmounts only after exit, and cancels unmount when an exit reverses", async () => {
    const fixture = (open: boolean) => (
      <GlassMorphGroup>
        <GlassMorphItem morphId="one">
          <button type="button">Trigger</button>
        </GlassMorphItem>
        <GlassMorphItem morphId="two" present={open} sourceId="one">
          <input aria-label="Query" />
        </GlassMorphItem>
      </GlassMorphGroup>
    )
    const view = render(fixture(true))
    const input = view.getByRole("textbox")
    view.rerender(fixture(false))
    await act(async () => {})
    act(() => {
      for (const cb of clock.callbacks) cb(1 / 60)
    })
    const current = view.container.querySelector("clipPath path")?.getAttribute("d")
    view.rerender(fixture(true))
    await act(async () => {})
    expect(view.container.querySelector("clipPath path")?.getAttribute("d")).toBe(current)
    settle()
    expect(view.getByRole("textbox")).toBe(input)
    view.rerender(fixture(false))
    await act(async () => {})
    expect(input).toBeInTheDocument()
    settle()
    await act(async () => {})
    expect(input).not.toBeInTheDocument()
  })
  it("registers a surface through wrappers and keeps nested glass independent", async () => {
    const view = render(
      <GlassMorphGroup>
        <GlassMorphItem morphId="one">
          <section>
            <TestSurface data-testid="panel">
              <TestSurface data-testid="nested" />
            </TestSurface>
          </section>
        </GlassMorphItem>
      </GlassMorphGroup>,
    )
    await act(async () => {})
    expect(view.getByTestId("panel")).toHaveAttribute("data-glass-morph-surface", "shared")
    expect(view.getByTestId("nested")).not.toHaveAttribute("data-glass-morph-surface")
  })
  it("uses the explicit source even when another surface is nearer", async () => {
    const fixture = (open: boolean) => (
      <GlassMorphGroup>
        <GlassMorphItem morphId="one">
          <button type="button">Near</button>
        </GlassMorphItem>
        <GlassMorphItem morphId="two">
          <button type="button">Source</button>
        </GlassMorphItem>
        <GlassMorphItem morphId="new" present={open} sourceId="two">
          <input />
        </GlassMorphItem>
      </GlassMorphGroup>
    )
    const view = render(fixture(false))
    view.rerender(fixture(true))
    await act(async () => {})
    const content = view.container.querySelector<HTMLElement>('[data-glass-morph-item="new"] .lq-glass-morph-content')
    expect(content?.style.translate).toBe("80px 0px")
    settle()
  })
  it("server-renders real controls and unique clips without scheduling frames", () => {
    const html = renderToString(
      <>
        <Fixture />
        <Fixture />
      </>,
    )
    const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((match) => match[1])
    expect(new Set(ids).size).toBe(2)
    expect(html).toContain("One")
    expect(clock.callbacks.size).toBe(0)
  })
  it("starts at rest, animates CSS geometry, then unsubscribes", () => {
    const { container, rerender } = render(<Fixture />)
    const path = container.querySelector("clipPath path")
    if (!path) throw new Error("Missing morph path")
    const initial = path.getAttribute("d")
    expect(clock.callbacks.size).toBe(0)
    offset = 44
    rerender(<Fixture version={1} />)
    expect(clock.callbacks.size).toBe(1)
    settle()
    expect(path.getAttribute("d")).not.toBe(initial)
    expect(container.firstElementChild?.getAttribute("data-morph-animating")).toBe("false")
    expect(clock.callbacks.size).toBe(0)
  })
  it("reverses from the in-flight geometry and cleans up on unmount", () => {
    const { container, rerender, unmount } = render(<Fixture />)
    offset = 44
    rerender(<Fixture version={1} />)
    act(() => {
      for (const cb of clock.callbacks) cb(1 / 60)
    })
    const current = container.querySelector("clipPath path")?.getAttribute("d")
    offset = 80
    rerender(<Fixture version={2} />)
    expect(container.querySelector("clipPath path")?.getAttribute("d")).toBe(current)
    expect(clock.callbacks.size).toBe(1)
    unmount()
    expect(clock.callbacks.size).toBe(0)
  })
  it("retains controls and transfers focus when their surface disappears", () => {
    const { getByText, rerender, container } = render(<Fixture />)
    const one = getByText("One")
    one.focus()
    compact = true
    rerender(<Fixture version={1} />)
    expect(document.activeElement).toBe(getByText("Expand"))
    settle()
    expect(container.querySelector("clipPath path")?.getAttribute("d")?.match(/Z/g)).toHaveLength(1)
    compact = false
    rerender(<Fixture version={2} />)
    expect(getByText("One")).toBe(one)
    expect(document.activeElement).toBe(one)
    settle()
  })
  it("snaps on reduced motion changes and when animation is disabled", () => {
    const { container, rerender } = render(<Fixture />)
    offset = 44
    rerender(<Fixture version={1} />)
    reduced = true
    act(() => mediaChanged())
    expect(clock.callbacks.size).toBe(0)
    expect(container.firstElementChild?.getAttribute("data-morph-animating")).toBe("false")
    reduced = false
    offset = 80
    rerender(<Fixture version={2} animated={false} />)
    expect(clock.callbacks.size).toBe(0)
  })
})

function ForwardedSurface({ forwardedRef }: { forwardedRef: Ref<HTMLDivElement> }) {
  const ref = useGlassMorphSurface(forwardedRef, true)
  return <div ref={ref}>Surface</div>
}
for (const kind of ["object", "callback", "cleanup"] as const) {
  it(`cleans up group and surface ${kind} refs`, () => {
    const groupCleanup = vi.fn()
    const surfaceCleanup = vi.fn()
    const groupCallback = vi.fn(() => (kind === "cleanup" ? groupCleanup : undefined))
    const surfaceCallback = vi.fn(() => (kind === "cleanup" ? surfaceCleanup : undefined))
    const groupObject = createRef<HTMLDivElement>()
    const surfaceObject = createRef<HTMLDivElement>()
    const view = render(
      <GlassMorphGroup ref={kind === "object" ? groupObject : groupCallback}>
        <GlassMorphItem morphId="one">
          <ForwardedSurface forwardedRef={kind === "object" ? surfaceObject : surfaceCallback} />
        </GlassMorphItem>
      </GlassMorphGroup>,
    )
    if (kind === "object") {
      expect(groupObject.current).toBe(view.container.firstChild)
      expect(surfaceObject.current).toBe(view.getByText("Surface"))
    }
    view.unmount()
    if (kind === "object") {
      expect(groupObject.current).toBeNull()
      expect(surfaceObject.current).toBeNull()
    } else if (kind === "cleanup") {
      expect(groupCleanup).toHaveBeenCalledOnce()
      expect(surfaceCleanup).toHaveBeenCalledOnce()
    } else {
      expect(groupCallback).toHaveBeenLastCalledWith(null)
      expect(surfaceCallback).toHaveBeenLastCalledWith(null)
    }
  })
}
it("rejects multiple participating surfaces in one item", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {})
  expect(() =>
    render(
      <GlassMorphGroup>
        <GlassMorphItem morphId="one">
          <TestSurface />
          <TestSurface />
        </GlassMorphItem>
      </GlassMorphGroup>,
    ),
  ).toThrow("GlassMorphItem accepts one surface")
  errors.mockRestore()
})
it("unmounts exiting content after the transition when keepMounted is omitted", async () => {
  const fixture = (present: boolean) => (
    <GlassMorphGroup>
      <GlassMorphItem morphId="one" present={present}>
        <button type="button">Transient</button>
      </GlassMorphItem>
    </GlassMorphGroup>
  )
  const view = render(fixture(true))
  view.rerender(fixture(false))
  await act(async () => {})
  settle()
  expect(view.queryByText("Transient")).toBeNull()
})
