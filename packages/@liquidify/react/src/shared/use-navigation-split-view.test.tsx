import "../test-utils/adaptive-browser"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { useRef } from "react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import {
  type AdaptiveLayoutController,
  type AdaptiveLayoutControllerOptions,
  useAdaptiveLayoutController,
} from "./use-navigation-split-view"

let layout: AdaptiveLayoutController
let resize: () => void
let width = 390
let height = 1000
const unobserve = vi.fn()
type Options = Omit<AdaptiveLayoutControllerOptions, "rootRef" | "scrollRef">
function Shell(options: Options) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  layout = useAdaptiveLayoutController({ ...options, rootRef, scrollRef })
  return (
    <div {...layout.getRootProps()}>
      <header {...layout.getBarProps("top")}>
        <button type="button">Top</button>
      </header>
      <main {...layout.getScrollProps()}>
        <div data-testid="content">Content</div>
      </main>
      <footer {...layout.getBarProps("bottom")}>
        <button type="button">Bottom</button>
      </footer>
      <aside {...layout.getSidebarProps()}>
        <button type="button">Sidebar</button>
      </aside>
    </div>
  )
}
beforeEach(() => {
  width = 390
  height = 1000
  unobserve.mockClear()
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe() {}
      unobserve = unobserve
      disconnect() {}
    },
  )
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ width, height: 100, x: 0, y: 0 }) as DOMRect,
  )
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => height)
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100)
})
afterEach(() => vi.restoreAllMocks())
function scroll(top: number) {
  const main = screen.getByRole("main")
  main.scrollTop = top
  fireEvent.scroll(main)
}
it.each(["expanded", "hidden"] as const)(
  "measures the first upward scroll from a restored position with %s bars",
  (state) => {
    let restoredTop = 400
    vi.spyOn(HTMLElement.prototype, "scrollTop", "get").mockImplementation(() => restoredTop)
    render(<Shell scrollBehavior="hide" topBar={{ defaultState: state }} bottomBar={{ defaultState: state }} />)
    restoredTop = 370
    fireEvent.scroll(screen.getByRole("main"))
    expect(layout.topBarState).toBe("expanded")
    expect(layout.bottomBarState).toBe("expanded")
    restoredTop = 430
    fireEvent.scroll(screen.getByRole("main"))
    expect(layout.topBarState).toBe("hidden")
    expect(layout.bottomBarState).toBe("hidden")
  },
)
it("hides with directional travel, restores at boundaries, and recovers keyboard access", () => {
  render(<Shell scrollBehavior="hide" />)
  scroll(60)
  expect(layout.topBarState).toBe("hidden")
  fireEvent.keyDown(screen.getByRole("main"), { key: "Tab" })
  expect(layout.topBarState).toBe("expanded")
  scroll(130)
  scroll(100)
  expect(layout.bottomBarState).toBe("expanded")
  scroll(180)
  scroll(900)
  expect(layout.topBarState).toBe("expanded")
  act(() => layout.requestBarState("bottom", "hidden"))
  act(() => layout.expand())
  expect(layout.bottomBarState).toBe("expanded")
})
it("minimizes only measurable registered regions and honors the wide-layout policy", () => {
  width = 1000
  const view = render(<Shell scrollBehavior="minimize" />)
  scroll(80)
  expect(layout.topBarState).toBe("expanded")
  view.rerender(<Shell scrollBehavior="minimize" topBar={{ wide: true }} />)
  scroll(150)
  expect(layout.topBarState).toBe("expanded")
  const region = screen.getByRole("button", { name: "Top" })
  vi.spyOn(region, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList)
  let unregister = () => {}
  act(() => {
    unregister = layout.registerRegion("top", region)
  })
  scroll(220)
  expect(layout.topBarState).toBe("minimized")
  act(() => layout.expand("top"))
  scroll(220)
  expect(layout.topBarState).toBe("expanded")
  act(() => unregister())
})
it("suspends scrolling during pointer and composition sessions and releases on blur or pointerup", () => {
  render(<Shell scrollBehavior="hide" />)
  const top = screen.getByRole("button", { name: "Top" })
  const bottom = screen.getByRole("button", { name: "Bottom" })
  fireEvent.compositionStart(top)
  fireEvent.pointerDown(bottom)
  scroll(80)
  expect(layout.topBarState).toBe("expanded")
  expect(layout.bottomBarState).toBe("expanded")
  fireEvent.compositionEnd(top)
  fireEvent.pointerUp(document)
  scroll(160)
  expect(layout.topBarState).toBe("hidden")
  expect(layout.bottomBarState).toBe("hidden")
  act(() => layout.expand())
  fireEvent.compositionStart(top)
  fireEvent.pointerDown(bottom)
  fireEvent.blur(window)
  scroll(240)
  expect(layout.topBarState).toBe("hidden")
  expect(layout.bottomBarState).toBe("hidden")
})
it("sidebar focus restores both bars and releases its focus ownership on exit", () => {
  render(<Shell scrollBehavior="hide" defaultSidebarOpen />)
  scroll(80)
  const sidebar = screen.getByRole("button", { name: "Sidebar" })
  act(() => sidebar.focus())
  expect(layout.topBarState).toBe("expanded")
  expect(layout.bottomBarState).toBe("expanded")
  act(() => screen.getByRole("main").focus())
  scroll(160)
  expect(layout.topBarState).toBe("hidden")
  act(() => layout.setSidebarOpen(false))
  act(() => layout.setSidebarOpen(false))
  expect(layout.sidebarOpen).toBe(false)
})
it("resets on navigation, loss of overflow, and breakpoint changes, and reobserves replaced content", async () => {
  const view = render(<Shell scrollBehavior="hide" />)
  scroll(80)
  view.rerender(<Shell scrollBehavior="hide" topBar={{ resetKey: "next" }} />)
  expect(layout.topBarState).toBe("expanded")
  const top = screen.getByRole("button", { name: "Top" })
  act(() => top.focus())
  width = 1000
  act(() => resize())
  expect(layout.compactLayout).toBe(false)
  expect(screen.getByRole("main")).toHaveFocus()
  scroll(160)
  height = 100
  act(() => resize())
  expect(layout.bottomBarState).toBe("expanded")
  await act(async () => {
    screen.getByTestId("content").replaceWith(document.createElement("p"))
  })
  expect(unobserve).toHaveBeenCalled()
})
