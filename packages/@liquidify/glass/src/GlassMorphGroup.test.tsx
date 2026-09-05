import { act, render } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GlassMorphGroup, GlassMorphItem } from "./GlassMorphGroup"

const clock = vi.hoisted(() => ({ callbacks: new Set<(dt: number) => void>() }))
vi.mock("@liquidify/motion", async (original) => ({
  ...(await original<typeof import("@liquidify/motion")>()),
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
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const settle = () =>
  act(() => {
    for (let n = 0; n < 300 && clock.callbacks.size; n++) for (const cb of [...clock.callbacks]) cb(1 / 60)
  })

describe("GlassMorphGroup", () => {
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
