import { runAxeUnit } from "../../test-utils/axe-unit"
import "../../test-utils/adaptive-browser"
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react"
import { createRef, StrictMode, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import {
  AdaptiveLayoutProvider,
  useAdaptiveLayoutContext,
  useAdaptiveLayoutInteraction,
} from "../../shared/adaptive-layout-context"
import {
  type AdaptiveBarState,
  type UseAdaptiveAppLayoutOptions,
  useAdaptiveAppLayout,
} from "../../shared/use-adaptive-app-layout"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { renderSsrAndHydrate } from "../../test-utils/ssr-harness"
import { assertNoLeaks, renderStrictModeTeardown } from "../../test-utils/strictmode-teardown"
import { Button } from "../button/button"
import { MinimizableBarRegion } from "../minimizable-bar-region/minimizable-bar-region"
import { AdaptiveAppLayout } from "./adaptive-app-layout"

it("uses localized labels for both default sidebar toggle states", () => {
  render(
    <AdaptiveAppLayout
      sidebar="Navigation"
      sidebarToggleLabels={{ show: "Afficher le panneau", hide: "Masquer le panneau" }}
    >
      Content
    </AdaptiveAppLayout>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Masquer le panneau" }))
  expect(screen.getByRole("button", { name: "Afficher le panneau" }).getAttribute("aria-expanded")).toBe("false")
  fireEvent.click(screen.getByRole("button", { name: "Afficher le panneau" }))
  expect(screen.getByRole("button", { name: "Masquer le panneau" }).getAttribute("aria-expanded")).toBe("true")
})

function Commands({ target }: { target: "top" | "bottom" }) {
  const layout = useAdaptiveLayoutContext()
  return <Button onPress={() => layout?.requestBarState(target, "minimized")}>Minimize</Button>
}

for (const target of ["top", "bottom"] as const) {
  const element = ({
    value,
    defaultValue,
    onChange,
  }: {
    value?: AdaptiveBarState
    defaultValue?: AdaptiveBarState
    onChange?: (next: AdaptiveBarState) => void
  }) => (
    <AdaptiveAppLayout
      {...{
        [target === "top" ? "topBar" : "bottomBar"]: {
          state: value,
          defaultState: defaultValue,
          onStateChange: (next: AdaptiveBarState) => onChange?.(next),
        },
      }}
    >
      <Commands target={target} />
    </AdaptiveAppLayout>
  )
  describeControlledStateContract<AdaptiveBarState>({
    componentName: "AdaptiveAppLayout",
    propName: `${target}Bar.state`,
    initial: "expanded",
    other: "hidden",
    expectedRequest: "minimized",
    element,
    readValue: () =>
      document.querySelector(".lq-adaptive-app")?.getAttribute(`data-${target}-state`) as AdaptiveBarState,
    requestChange: () => fireEvent.click(screen.getByRole("button", { name: "Minimize" })),
    ssrMarker: (value) => `data-${target}-state="${value}"`,
    silentInteractions: [
      {
        name: "same presentation",
        element: (onChange) => element({ value: "minimized", onChange }),
        interact: () => fireEvent.click(screen.getByRole("button", { name: "Minimize" })),
      },
    ],
  })
}

describeControlledStateContract<boolean>({
  componentName: "AdaptiveAppLayout",
  propName: "sidebarOpen",
  initial: true,
  other: false,
  expectedRequest: false,
  element: ({ value, defaultValue, onChange }) => (
    <AdaptiveAppLayout
      sidebar={<p>Sidebar</p>}
      sidebarOpen={value}
      defaultSidebarOpen={defaultValue}
      onSidebarOpenChange={(next) => onChange?.(next)}
    >
      <p>Content</p>
    </AdaptiveAppLayout>
  ),
  readValue: () => screen.getByRole("button", { name: /sidebar/ }).getAttribute("aria-expanded") === "true",
  requestChange: () => fireEvent.click(screen.getByRole("button", { name: /sidebar/ })),
  ssrMarker: (value) => `data-sidebar-hidden="${!value}"`,
  silentInteractions: [
    {
      name: "unrelated content activation",
      element: (onChange) => (
        <AdaptiveAppLayout sidebar={<p>Sidebar</p>} onSidebarOpenChange={onChange}>
          <Button>Independent</Button>
        </AdaptiveAppLayout>
      ),
      interact: () => fireEvent.click(screen.getByText("Independent")),
    },
  ],
})

describe("AdaptiveAppLayout composition", () => {
  it("preserves a seeded minimized region through Strict Mode registration replay", async () => {
    render(
      <StrictMode>
        <AdaptiveAppLayout
          bottomBar={{
            defaultState: "minimized",
            center: (
              <MinimizableBarRegion
                expandLabel="Restore"
                items={[{ id: "action", content: <Button>Action</Button> }]}
              />
            ),
          }}
        >
          {null}
        </AdaptiveAppLayout>
      </StrictMode>,
    )
    await act(async () => {})
    expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-bottom-state", "minimized")
  })

  it("hands focus out of a bar when the parent explicitly hides it", () => {
    const content = <input aria-label="Bar draft" />
    const { rerender } = render(
      <AdaptiveAppLayout topBar={{ state: "expanded", center: content }}>{null}</AdaptiveAppLayout>,
    )
    screen.getByLabelText("Bar draft").focus()
    rerender(<AdaptiveAppLayout topBar={{ state: "hidden", center: content }}>{null}</AdaptiveAppLayout>)
    expect(screen.getByRole("main")).toHaveFocus()
  })
  it("keeps bars pinned by default and does not require navigation, controls, or a sidebar", () => {
    render(
      <AdaptiveAppLayout>
        <p>Content</p>
      </AdaptiveAppLayout>,
    )
    expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-scroll-behavior", "pinned")
    expect(screen.queryByRole("complementary")).toBeNull()
  })

  it("allows entire bars and the default toggle to be omitted", () => {
    render(
      <AdaptiveAppLayout topBar={null} bottomBar={null} sidebar={<p>Sidebar</p>} sidebarToggle={null}>
        <p>Content</p>
      </AdaptiveAppLayout>,
    )
    expect(screen.queryByRole("banner")).toBeNull()
    expect(screen.queryByRole("contentinfo")).toBeNull()
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("passes the controller into slots and preserves native content handlers and refs", () => {
    const root = createRef<HTMLDivElement>()
    const content = createRef<HTMLElement>()
    const change = vi.fn()
    const scroll = vi.fn()
    render(
      <AdaptiveAppLayout
        ref={root}
        contentProps={{ ref: content, onScroll: scroll }}
        topBar={{ start: (layout) => <Button onPress={() => layout?.setSidebarOpen(false)}>Close panel</Button> }}
        sidebar={<input aria-label="Draft" defaultValue="seed" onChange={change} />}
      >
        <p>Content</p>
      </AdaptiveAppLayout>,
    )
    fireEvent.change(screen.getByLabelText("Draft"), { target: { value: "edited" } })
    fireEvent.scroll(screen.getByRole("main"))
    fireEvent.click(screen.getByText("Close panel"))
    expect(change).toHaveBeenCalledTimes(1)
    expect(scroll).toHaveBeenCalledTimes(1)
    expect(root.current).toHaveAttribute("data-sidebar-hidden", "true")
    expect(content.current).toBe(screen.getByRole("main"))
    expect(screen.getByLabelText("Draft")).toHaveValue("edited")
  })

  it("reports committed parent updates separately from refused requests", () => {
    const request = vi.fn()
    const observed = vi.fn()
    const { rerender } = render(
      <AdaptiveAppLayout topBar={{ state: "expanded", onStateChange: request }} onPresentationChange={observed}>
        <Commands target="top" />
      </AdaptiveAppLayout>,
    )
    fireEvent.click(screen.getByText("Minimize"))
    expect(request).toHaveBeenCalledWith("minimized", {
      previous: "expanded",
      current: "minimized",
      reason: "programmatic",
    })
    expect(observed).not.toHaveBeenCalled()
    rerender(
      <AdaptiveAppLayout topBar={{ state: "hidden", onStateChange: request }} onPresentationChange={observed}>
        <Commands target="top" />
      </AdaptiveAppLayout>,
    )
    expect(observed).toHaveBeenCalledExactlyOnceWith({
      target: "top",
      previous: "expanded",
      current: "hidden",
      reason: "controlled",
    })
  })

  it("does not require browser globals during server rendering", () => {
    expect(
      renderToString(
        <AdaptiveAppLayout>
          <p>SSR</p>
        </AdaptiveAppLayout>,
      ),
    ).toContain("SSR")
  })
})

function hookFixture(overrides: Partial<UseAdaptiveAppLayoutOptions> = {}) {
  const root = document.createElement("section")
  const scroll = document.createElement("main")
  root.append(scroll)
  Object.defineProperties(scroll, { scrollHeight: { value: 1000, configurable: true }, clientHeight: { value: 200 } })
  const options = { rootRef: { current: root }, scrollRef: { current: scroll }, ...overrides }
  return { ...renderHook((props) => useAdaptiveAppLayout(props), { initialProps: options }), scroll }
}

describe("headless layout policies", () => {
  it("applies chained requests against the latest uncontrolled value", () => {
    const { result } = hookFixture()
    act(() => {
      result.current.requestBarState("top", "hidden")
      result.current.requestBarState("top", "expanded")
      result.current.setSidebarOpen(false)
      result.current.setSidebarOpen(true)
    })
    expect(result.current.topBarState).toBe("expanded")
    expect(result.current.sidebarOpen).toBe(true)
  })
  it("keeps the top bar pinned while the bottom hides, without querying app controls", () => {
    const { result, scroll } = hookFixture({ bottomBar: { scrollBehavior: "hide" } })
    act(() => {
      scroll.scrollTop = 100
      result.current.getScrollProps().onScroll?.({ target: scroll, currentTarget: scroll } as never)
    })
    expect(result.current.topBarState).toBe("expanded")
    expect(result.current.bottomBarState).toBe("hidden")
  })

  it("composes simultaneous registrations and releases only the removed owner", () => {
    const { result, scroll } = hookFixture({ bottomBar: { scrollBehavior: "hide" } })
    let first = () => {}
    let second = () => {}
    act(() => {
      first = result.current.registerInteraction("bottom")
      second = result.current.registerInteraction("bottom")
    })
    act(first)
    act(() => {
      scroll.scrollTop = 100
      result.current.getScrollProps().onScroll?.({ target: scroll, currentTarget: scroll } as never)
    })
    expect(result.current.bottomBarState).toBe("expanded")
    act(second)
    act(() => {
      scroll.scrollTop = 200
      result.current.getScrollProps().onScroll?.({ target: scroll, currentTarget: scroll } as never)
    })
    expect(result.current.bottomBarState).toBe("hidden")
  })

  it("ignores nested scroll events and honors consumer event cancellation", () => {
    const { result, scroll } = hookFixture({ scrollBehavior: "hide" })
    act(() => {
      scroll.scrollTop = 100
      result.current
        .getScrollProps()
        .onScroll?.({ target: document.createElement("div"), currentTarget: scroll } as never)
    })
    expect(result.current.bottomBarState).toBe("expanded")
    const event = {
      target: scroll,
      currentTarget: scroll,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true
      },
    }
    act(() => result.current.getScrollProps({ onScroll: (e) => e.preventDefault() }).onScroll?.(event as never))
    expect(result.current.bottomBarState).toBe("expanded")
  })

  it("registers a React portal through context without interpreting aria-expanded", () => {
    function Editor() {
      useAdaptiveLayoutInteraction({ active: true, target: "bottom" })
      return <input aria-label="Editor" />
    }
    function Host() {
      const root = useRef<HTMLElement>(null)
      const scroll = useRef<HTMLElement>(null)
      const controller = useAdaptiveAppLayout({ rootRef: root, scrollRef: scroll })
      const [open, setOpen] = useState(false)
      return (
        <AdaptiveLayoutProvider controller={controller}>
          <section {...controller.getRootProps()}>
            <main {...controller.getScrollProps()}>
              <Button onPress={() => setOpen(true)}>Edit</Button>
              {open && createPortal(<Editor />, document.body)}
            </main>
          </section>
        </AdaptiveLayoutProvider>
      )
    }
    render(<Host />)
    fireEvent.click(screen.getByText("Edit"))
    expect(screen.getByLabelText("Editor")).toBeInTheDocument()
  })
})

function BareShell() {
  const root = useRef<HTMLElement>(null)
  const scroll = useRef<HTMLElement>(null)
  const controller = useAdaptiveAppLayout({ rootRef: root, scrollRef: scroll })
  return (
    <section {...controller.getRootProps()}>
      <main {...controller.getScrollProps()}>Content</main>
    </section>
  )
}

it("hydrates the shell without a markup mismatch", () => {
  const result = renderSsrAndHydrate(
    <AdaptiveAppLayout title="Hydration">
      <p>Content</p>
    </AdaptiveAppLayout>,
  )
  expect(result.mismatches).toEqual([])
  result.unmount()
})

it("releases controller observers and listeners after Strict Mode teardown", () => {
  assertNoLeaks(renderStrictModeTeardown(<BareShell />))
})

it("provides accessible semantics for composed content", async () => {
  const { container } = render(
    <AdaptiveAppLayout sidebar={<p>Workspace</p>}>
      <h1>Content</h1>
    </AdaptiveAppLayout>,
  )
  expect(await runAxeUnit(container)).toEqual([])
})

describe("content clearance", () => {
  it("measures owned bars independently of transforms and refreshes omitted bars", () => {
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains("lq-adaptive-toolbar")
        ? 72
        : this.classList.contains("lq-adaptive-navigation")
          ? 96
          : 0
    })
    try {
      const { container, rerender } = render(<AdaptiveAppLayout contentInset="none">Content</AdaptiveAppLayout>)
      const root = container.querySelector<HTMLElement>(".lq-adaptive-app")
      if (!root) throw new Error("Missing adaptive layout root")
      expect(root).toHaveAttribute("data-content-inset", "none")
      expect(root.style.getPropertyValue("--app-measured-top")).toBe("72px")
      expect(root.style.getPropertyValue("--app-measured-bottom")).toBe("96px")
      rerender(
        <AdaptiveAppLayout topBar={null} bottomBar={null}>
          Content
        </AdaptiveAppLayout>,
      )
      expect(root).toHaveAttribute("data-content-inset", "automatic")
      expect(root.style.getPropertyValue("--app-measured-top")).toBe("0px")
      expect(root.style.getPropertyValue("--app-measured-bottom")).toBe("0px")
    } finally {
      height.mockRestore()
    }
  })
})
