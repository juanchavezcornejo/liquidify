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
  useNavigationSplitViewContext,
} from "../../shared/adaptive-layout-context"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import {
  type AdaptiveBarState,
  type UseNavigationSplitViewOptions,
  useAdaptiveLayoutController,
  useNavigationSplitView,
} from "../../shared/use-navigation-split-view"
import { renderSsrAndHydrate } from "../../test-utils/ssr-harness"
import { assertNoLeaks, renderStrictModeTeardown } from "../../test-utils/strictmode-teardown"
import { Button } from "../button/button"
import { MinimizableBarRegion } from "../minimizable-bar-region/minimizable-bar-region"
import { type NavigationSplitViewProps, NavigationSplitView as SplitView } from "./navigation-split-view"

function NavigationSplitView(props: NavigationSplitViewProps) {
  return (
    <SplitView
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      compactPresentation="modal"
      {...props}
    />
  )
}

it("uses localized labels for both default sidebar toggle states", () => {
  render(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar="Navigation"
      sidebarToggleLabels={{ show: "Afficher le panneau", hide: "Masquer le panneau" }}
    >
      Content
    </NavigationSplitView>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Masquer le panneau" }))
  expect(screen.getByRole("button", { name: "Afficher le panneau" }).getAttribute("aria-expanded")).toBe("false")
  fireEvent.click(screen.getByRole("button", { name: "Afficher le panneau" }))
  expect(screen.getByRole("button", { name: "Masquer le panneau" }).getAttribute("aria-expanded")).toBe("true")
})

function Commands({ target }: { target: "top" | "bottom" }) {
  const layout = useAdaptiveLayoutContext()
  return (
    <Button aria-label="Minimize" onClick={() => layout?.requestBarState(target, "minimized")}>
      Minimize
    </Button>
  )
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
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      {...{
        [target === "top" ? "topBar" : "bottomBar"]: {
          state: value,
          defaultState: defaultValue,
          onStateChange: (next: AdaptiveBarState) => onChange?.(next),
        },
      }}
    >
      <Commands target={target} />
    </NavigationSplitView>
  )
  describeControlledStateContract<AdaptiveBarState>({
    componentName: "NavigationSplitView",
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

describeControlledStateContract<"all" | "detailOnly">({
  componentName: "NavigationSplitView",
  propName: "value",
  initial: "all",
  other: "detailOnly",
  expectedRequest: "detailOnly",
  element: ({ value, defaultValue, onChange }) => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar={<p>Sidebar</p>}
      {...(value !== undefined ? { value } : { defaultValue })}
      onChange={(next) => onChange?.(next as "all" | "detailOnly")}
    >
      <p>Content</p>
    </NavigationSplitView>
  ),
  readValue: () =>
    screen.getByRole("button", { name: /sidebar/ }).getAttribute("aria-expanded") === "true" ? "all" : "detailOnly",
  requestChange: () => fireEvent.click(screen.getByRole("button", { name: /sidebar/ })),
  ssrMarker: (value) => `data-sidebar-hidden="${value === "detailOnly"}"`,
  silentInteractions: [
    {
      name: "unrelated content activation",
      element: (onChange) => (
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
          sidebar={<p>Sidebar</p>}
          onChange={(next) => onChange(next as "all" | "detailOnly")}
        >
          <Button aria-label="Independent">Independent</Button>
        </NavigationSplitView>
      ),
      interact: () => fireEvent.click(screen.getByText("Independent")),
    },
  ],
})

describe("NavigationSplitView composition", () => {
  it("preserves a seeded minimized region through Strict Mode registration replay", async () => {
    render(
      <StrictMode>
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
          bottomBar={{
            defaultState: "minimized",
            center: (
              <MinimizableBarRegion
                expandLabel="Restore"
                items={[{ id: "action", content: <Button aria-label="Action">Action</Button> }]}
              />
            ),
          }}
        >
          {null}
        </NavigationSplitView>
      </StrictMode>,
    )
    await act(async () => {})
    expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-bottom-state", "minimized")
  })

  it("hands focus out of a bar when the parent explicitly hides it", () => {
    const content = <input aria-label="Bar draft" />
    const { rerender } = render(
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        topBar={{ state: "expanded", center: content }}
      >
        {null}
      </NavigationSplitView>,
    )
    screen.getByLabelText("Bar draft").focus()
    rerender(
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        topBar={{ state: "hidden", center: content }}
      >
        {null}
      </NavigationSplitView>,
    )
    expect(screen.getByRole("main")).toHaveFocus()
  })
  it("keeps bars pinned by default and does not require navigation, controls, or a sidebar", () => {
    render(
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      >
        <p>Content</p>
      </NavigationSplitView>,
    )
    expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-scroll-behavior", "pinned")
    expect(screen.queryByRole("complementary")).toBeNull()
  })

  it("allows entire bars and the default toggle to be omitted", () => {
    render(
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        topBar={null}
        bottomBar={null}
        sidebar={<p>Sidebar</p>}
        sidebarToggle={null}
      >
        <p>Content</p>
      </NavigationSplitView>,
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
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        ref={root}
        contentProps={{ ref: content, onScroll: scroll }}
        topBar={{
          start: (layout) => (
            <Button aria-label="Close panel" onClick={() => layout?.setSidebarOpen(false)}>
              Close panel
            </Button>
          ),
        }}
        sidebar={<input aria-label="Draft" defaultValue="seed" onChange={change} />}
      >
        <p>Content</p>
      </NavigationSplitView>,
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
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        topBar={{ state: "expanded", onStateChange: request }}
        onPresentationChange={observed}
      >
        <Commands target="top" />
      </NavigationSplitView>,
    )
    fireEvent.click(screen.getByText("Minimize"))
    expect(request).toHaveBeenCalledWith("minimized", {
      previous: "expanded",
      current: "minimized",
      reason: "programmatic",
    })
    expect(observed).not.toHaveBeenCalled()
    rerender(
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        topBar={{ state: "hidden", onStateChange: request }}
        onPresentationChange={observed}
      >
        <Commands target="top" />
      </NavigationSplitView>,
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
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        >
          <p>SSR</p>
        </NavigationSplitView>,
      ),
    ).toContain("SSR")
  })
})

function hookFixture(overrides: Partial<UseNavigationSplitViewOptions> = {}) {
  const root = document.createElement("section")
  const scroll = document.createElement("main")
  root.append(scroll)
  Object.defineProperties(scroll, { scrollHeight: { value: 1000, configurable: true }, clientHeight: { value: 200 } })
  const options = { rootRef: { current: root }, scrollRef: { current: scroll }, ...overrides }
  return { ...renderHook((props) => useNavigationSplitView(props), { initialProps: options }), scroll, options }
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
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Editor() {
      useAdaptiveLayoutInteraction({ active: true, target: "bottom" })
      return <input aria-label="Editor" />
    }
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Host() {
      const root = useRef<HTMLElement>(null)
      const scroll = useRef<HTMLElement>(null)
      const controller = useNavigationSplitView({ rootRef: root, scrollRef: scroll })
      const [open, setOpen] = useState(false)
      return (
        <AdaptiveLayoutProvider {...controller}>
          <section {...controller.getRootProps()}>
            <main {...controller.getScrollProps()}>
              <Button aria-label="Edit" onClick={() => setOpen(true)}>
                Edit
              </Button>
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
  const controller = useNavigationSplitView({ rootRef: root, scrollRef: scroll })
  return (
    <section {...controller.getRootProps()}>
      <main {...controller.getScrollProps()}>Content</main>
    </section>
  )
}

it("hydrates the shell without a markup mismatch", () => {
  const result = renderSsrAndHydrate(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      title="Hydration"
    >
      <p>Content</p>
    </NavigationSplitView>,
  )
  expect(result.mismatches).toEqual([])
  result.unmount()
})

it("releases controller observers and listeners after Strict Mode teardown", () => {
  assertNoLeaks(renderStrictModeTeardown(<BareShell />))
})

it("provides accessible semantics for composed content", async () => {
  const { container } = render(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar={<p>Workspace</p>}
    >
      <h1>Content</h1>
    </NavigationSplitView>,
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
      const { container, rerender } = render(
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
          contentInset="none"
        >
          Content
        </NavigationSplitView>,
      )
      const root = container.querySelector<HTMLElement>(".lq-adaptive-app")
      if (!root) throw new Error("Missing adaptive layout root")
      expect(root).toHaveAttribute("data-content-inset", "none")
      expect(root.style.getPropertyValue("--app-measured-top")).toBe("72px")
      expect(root.style.getPropertyValue("--app-measured-bottom")).toBe("96px")
      rerender(
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
          topBar={null}
          bottomBar={null}
        >
          Content
        </NavigationSplitView>,
      )
      expect(root).toHaveAttribute("data-content-inset", "automatic")
      expect(root.style.getPropertyValue("--app-measured-top")).toBe("0px")
      expect(root.style.getPropertyValue("--app-measured-bottom")).toBe("0px")
    } finally {
      height.mockRestore()
    }
  })
})

it("reserves sidebar control space only for an actual toggle or visible title", () => {
  const { rerender, container } = render(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar={<p>Navigation</p>}
      sidebarToggle={null}
    >
      Content
    </NavigationSplitView>,
  )
  expect(container.querySelector(".lq-adaptive-app")).toHaveAttribute("data-sidebar-controls", "false")
  rerender(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar={<p>Navigation</p>}
    >
      Content
    </NavigationSplitView>,
  )
  expect(container.querySelector(".lq-adaptive-app")).toHaveAttribute("data-sidebar-controls", "true")
  rerender(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar={<p>Navigation</p>}
      sidebarToggle={null}
      sidebarTitle="Workspace"
    >
      Content
    </NavigationSplitView>,
  )
  expect(container.querySelector(".lq-adaptive-app")).toHaveAttribute("data-sidebar-controls", "true")
  expect(screen.getByText("Workspace")).toBeVisible()
  expect(container.querySelector(".lq-adaptive-app")).toHaveAttribute("data-sidebar-title", "true")
  expect(container.querySelector(".lq-adaptive-navigation-surface")).toHaveAttribute("data-custom-sidebar", "true")
  rerender(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar={<p>Navigation</p>}
      sidebarToggle={null}
      sidebarTitle="Workspace"
      value="detailOnly"
    >
      Content
    </NavigationSplitView>,
  )
  expect(screen.queryByText("Workspace")).not.toBeInTheDocument()
  expect(container.querySelector(".lq-adaptive-app")).not.toHaveAttribute("data-sidebar-title")
  expect(container.querySelector(".lq-adaptive-app")).toHaveAttribute("data-sidebar-controls", "false")
})

it("uses three semantic columns in compact stack mode, restores focus on back, and preserves detail state", () => {
  render(
    <SplitView
      skipLinkLabel="Skip to content"
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      topBar={null}
      bottomBar={null}
      sidebar={(navigation) => (
        <Button aria-label="Open folder" onClick={() => navigation.setPreferredCompactColumn("content")}>
          Open folder
        </Button>
      )}
      content={(navigation) => (
        <>
          <h2 tabIndex={-1}>Documents</h2>
          <Button aria-label="Open document" onClick={() => navigation.setPreferredCompactColumn("detail")}>
            Open document
          </Button>
        </>
      )}
    >
      <h1 tabIndex={-1}>Document</h1>
      <input aria-label="Draft" defaultValue="Retained" />
    </SplitView>,
  )
  const folder = screen.getByRole("button", { name: "Open folder" })
  fireEvent.click(folder)
  expect(screen.getByRole("heading", { name: "Documents" })).toHaveFocus()
  expect(screen.queryByRole("main")).toBeNull()
  const document = screen.getByRole("button", { name: "Open document" })
  fireEvent.click(document)
  expect(screen.getByRole("heading", { name: "Document" })).toHaveFocus()
  fireEvent.change(screen.getByLabelText("Draft"), { target: { value: "Edited" } })
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  expect(document).toHaveFocus()
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  expect(folder).toHaveFocus()
  fireEvent.click(folder)
  fireEvent.click(document)
  expect(screen.getByLabelText("Draft")).toHaveValue("Edited")
})

it("keeps compact preference independent of expanded visibility and resolves missing content to detail", () => {
  const onChange = vi.fn()
  const onPreferredCompactColumnChange = vi.fn()
  const { rerender } = render(
    <SplitView
      skipLinkLabel="Skip to content"
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      sidebar="Sidebar"
      value="detailOnly"
      onChange={onChange}
      preferredCompactColumn="content"
      onPreferredCompactColumnChange={onPreferredCompactColumnChange}
    >
      Detail
    </SplitView>,
  )
  expect(screen.getByRole("main")).toBeVisible()
  expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-compact-column", "detail")
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  expect(onPreferredCompactColumnChange).toHaveBeenCalledExactlyOnceWith("sidebar")
  expect(onChange).not.toHaveBeenCalled()
  expect(screen.getByRole("main")).toBeVisible()
  rerender(
    <SplitView
      skipLinkLabel="Skip to content"
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      sidebar="Sidebar"
      value="detailOnly"
      onChange={onChange}
      preferredCompactColumn="sidebar"
      onPreferredCompactColumnChange={onPreferredCompactColumnChange}
    >
      Detail
    </SplitView>,
  )
  expect(screen.queryByRole("main")).toBeNull()
})

it("supports independent uncontrolled compact modal state and respects controlled dismissal rejection", () => {
  const onCompactOpenChange = vi.fn()
  const { unmount } = render(
    <SplitView
      skipLinkLabel="Skip to content"
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      compactPresentation="modal"
      compactSidebar="Navigation content"
      compactSidebarHeader={(closeButtonProps) => (
        <header>
          <Button {...closeButtonProps} size="large" />
          <a href="/">Home</a>
        </header>
      )}
      topBar={{
        start: (navigation) => (
          <Button aria-label="Open navigation" onClick={() => navigation.setCompactOpen(true)}>
            Open navigation
          </Button>
        ),
      }}
      onCompactOpenChange={onCompactOpenChange}
    >
      Detail
    </SplitView>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Open navigation" }))
  expect(screen.getByRole("dialog", { name: "Navigation" })).toBeVisible()
  expect(screen.getByRole("link", { name: "Home" })).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "Close navigation" }))
  expect(onCompactOpenChange).toHaveBeenLastCalledWith(false)
  unmount()
  render(
    <SplitView
      skipLinkLabel="Skip to content"
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      compactPresentation="modal"
      compactSidebar="Navigation content"
      compactOpen
      onCompactOpenChange={onCompactOpenChange}
    >
      Detail
    </SplitView>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Close navigation" }))
  expect(screen.getByRole("dialog", { name: "Navigation" })).toBeVisible()
})

it("skip navigation reveals compact detail before native fragment navigation", () => {
  const onPreferredCompactColumnChange = vi.fn()
  render(
    <SplitView
      skipLinkLabel="Skip to content"
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      sidebar="Folders"
      onPreferredCompactColumnChange={onPreferredCompactColumnChange}
    >
      Document
    </SplitView>,
  )
  expect(screen.queryByRole("main")).toBeNull()
  fireEvent.click(screen.getByRole("link", { name: "Skip to content" }))
  expect(onPreferredCompactColumnChange).toHaveBeenCalledExactlyOnceWith("detail")
  expect(screen.getByRole("main")).toHaveTextContent("Document")
})

it("focusing the sidebar controls restores an automatically hidden top bar", () => {
  render(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar="Folders"
      topBar={{ defaultState: "hidden" }}
    >
      Document
    </NavigationSplitView>,
  )
  expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-top-state", "hidden")
  fireEvent.focus(screen.getByRole("button", { name: "Hide sidebar" }))
  expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-top-state", "expanded")
})

it("dismisses an uncontrolled compact modal when the container expands", () => {
  const originalObserver = globalThis.ResizeObserver
  const callbacks = new Set<() => void>()
  let width = 390
  const bounds = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockImplementation(() => ({ width, height: 100, x: 0, y: 0 }) as DOMRect)
  vi.stubGlobal(
    "ResizeObserver",
    class {
      callback: () => void
      constructor(callback: () => void) {
        this.callback = callback
        callbacks.add(callback)
      }
      observe() {}
      unobserve() {}
      disconnect() {
        callbacks.delete(this.callback)
      }
    },
  )
  const onCompactOpenChange = vi.fn()
  try {
    const { unmount } = render(
      <SplitView
        skipLinkLabel="Skip to content"
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        backLabel="Back"
        compactSidebarLabel="Navigation"
        compactSidebarCloseLabel="Close navigation"
        compactPresentation="modal"
        compactSidebar="Folders"
        defaultCompactOpen
        onCompactOpenChange={onCompactOpenChange}
      >
        Document
      </SplitView>,
    )
    expect(screen.getByRole("dialog", { name: "Navigation" })).toBeVisible()
    width = 1440
    act(() => {
      for (const callback of [...callbacks]) callback()
    })
    expect(onCompactOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-scroll-layout", "wide")
    unmount()
  } finally {
    bounds.mockRestore()
    vi.stubGlobal("ResizeObserver", originalObserver)
  }
})

it("passes adaptive fields individually and only exposes complete split capabilities", () => {
  const rootRef = createRef<HTMLElement>()
  const scrollRef = createRef<HTMLElement>()
  const adaptive = renderHook(() => useAdaptiveLayoutController({ rootRef, scrollRef })).result.current
  const split = renderHook(() => useNavigationSplitView({ rootRef, scrollRef })).result.current
  const request = vi.fn()
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined before render.
  function Reader() {
    const layout = useAdaptiveLayoutContext()
    const navigation = useNavigationSplitViewContext()
    return (
      <button type="button" onClick={() => layout?.requestBarState("top", "expanded", "programmatic")}>
        {layout?.topBarState} {navigation?.compactColumn ?? "adaptive"}
      </button>
    )
  }
  const { rerender } = render(
    <AdaptiveLayoutProvider {...adaptive} topBarState="minimized" requestBarState={request}>
      <Reader />
    </AdaptiveLayoutProvider>,
  )
  fireEvent.click(screen.getByRole("button", { name: "minimized adaptive" }))
  expect(request).toHaveBeenCalledWith("top", "expanded", "programmatic")
  rerender(
    <AdaptiveLayoutProvider {...split} topBarState="expanded" compactColumn="detail">
      <Reader />
    </AdaptiveLayoutProvider>,
  )
  expect(screen.getByRole("button", { name: "expanded detail" })).toBeVisible()
})

it("provides nested split-view commands through context without exposing a controller outside the view", () => {
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  function Nested() {
    const controller = useNavigationSplitViewContext()
    return controller ? (
      <Button aria-label="Open from context" onClick={() => controller.setPreferredCompactColumn("detail")}>
        Open from context
      </Button>
    ) : (
      <p>No split view</p>
    )
  }
  const { rerender } = render(<Nested />)
  expect(screen.getByText("No split view")).toBeVisible()
  rerender(
    <SplitView
      skipLinkLabel="Skip to content"
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      backLabel="Back"
      compactSidebarLabel="Navigation"
      compactSidebarCloseLabel="Close navigation"
      sidebar={<Nested />}
    >
      Document
    </SplitView>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Open from context" }))
  expect(screen.getByRole("main")).toHaveTextContent("Document")
})

it("reports an uncontrolled sidebar toggle with its initiating reason", () => {
  const observed = vi.fn()
  render(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar="Folders"
      onPresentationChange={observed}
    >
      Detail
    </NavigationSplitView>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Hide sidebar" }))
  expect(observed).toHaveBeenCalledWith({ target: "sidebar", previous: true, current: false, reason: "toggle" })
})

it("reports controlled sidebar commits without leaking a rejected toggle reason", () => {
  const observed = vi.fn(),
    requested = vi.fn()
  const { rerender } = render(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar="Folders"
      value="all"
      onChange={requested}
      onPresentationChange={observed}
    >
      Detail
    </NavigationSplitView>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Hide sidebar" }))
  expect(requested).toHaveBeenCalledWith("detailOnly")
  expect(observed).not.toHaveBeenCalled()
  rerender(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      sidebar="Folders"
      value="detailOnly"
      onChange={requested}
      onPresentationChange={observed}
    >
      Detail
    </NavigationSplitView>,
  )
  expect(observed).toHaveBeenCalledWith({ target: "sidebar", previous: true, current: false, reason: "controlled" })
})

it("reports programmatic visibility changes and ignores no-op reason metadata", () => {
  const observed = vi.fn()
  const { result } = hookFixture({ onPresentationChange: observed })
  act(() => result.current.setSidebarOpen(true, "resize"))
  expect(observed).not.toHaveBeenCalled()
  act(() => result.current.setColumnVisibility("detailOnly"))
  expect(observed).toHaveBeenCalledExactlyOnceWith({
    target: "sidebar",
    previous: true,
    current: false,
    reason: "programmatic",
  })
})

it("does not reuse a visibility request when a later column change hides the sidebar", () => {
  const observed = vi.fn()
  const { result, rerender, options } = hookFixture({ columns: 2, onPresentationChange: observed })
  act(() => result.current.setColumnVisibility("doubleColumn"))
  expect(result.current.sidebarOpen).toBe(true)
  expect(observed).not.toHaveBeenCalled()
  // A no-op command must not attach fresh request metadata to the later layout change.
  act(() => result.current.setColumnVisibility("doubleColumn"))
  rerender({ ...options, columns: 3 })
  expect(observed).toHaveBeenCalledExactlyOnceWith({
    target: "sidebar",
    previous: true,
    current: false,
    reason: "controlled",
  })
})

for (const callerInert of [false, true]) {
  for (const hidden of [false, true]) {
    it(`retains caller sidebar inert=${callerInert} while shell hidden=${hidden}`, () => {
      render(
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
          sidebar={<button type="button">Sidebar field</button>}
          sidebarContentProps={{ inert: callerInert }}
          value={hidden ? "detailOnly" : "all"}
        >
          Detail
        </NavigationSplitView>,
      )
      const sidebar = document.querySelector(".lq-adaptive-primary")
      expect(sidebar?.hasAttribute("inert")).toBe(callerInert || hidden)
    })
  }
}

for (const explicit of [false, true]) {
  it(`does not allocate a missing sidebar (explicit=${explicit}) or alter the saved visibility`, () => {
    const change = vi.fn()
    render(
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        value="all"
        onChange={change}
        content="Middle"
        {...(explicit ? { showSidebar: false, sidebar: "Unused sidebar" } : {})}
      >
        Detail
      </NavigationSplitView>,
    )
    expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-sidebar-hidden", "true")
    expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-column-visibility", "all")
    expect(screen.queryByRole("complementary")).toBeNull()
    expect(change).not.toHaveBeenCalled()
  })
}

it("localizes the minimized navigation action independently of its visible compact label", () => {
  render(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      navigation={<Button aria-label="Inicio">Inicio</Button>}
      bottomBar={{ defaultState: "minimized" }}
      compactNavigation={{ label: "Menú", expandLabel: "Mostrar navegación" }}
    >
      Detalle
    </NavigationSplitView>,
  )
  const trigger = screen.getByRole("button", { name: "Mostrar navegación" })
  expect(trigger).toHaveTextContent("Menú")
  fireEvent.click(trigger)
  expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-bottom-state", "expanded")
})

it("falls back to the first available compact column without offering a back route to a missing sidebar", () => {
  const view = (content?: string) => (
    <NavigationSplitView
      skipLinkLabel="Skip to content"
      compactPresentation="stack"
      showSidebar={false}
      preferredCompactColumn="sidebar"
      content={content}
    >
      Document
    </NavigationSplitView>
  )
  const { container, rerender } = render(view("Files"))
  const app = container.querySelector(".lq-adaptive-app")
  expect(app).toHaveAttribute("data-compact-column", "content")
  expect(app).toHaveAttribute("data-compact-back", "false")
  rerender(view())
  expect(app).toHaveAttribute("data-compact-column", "detail")
  expect(app).toHaveAttribute("data-compact-back", "false")
})

it("keeps navigation-only styling off a bottom bar with custom content in any slot", () => {
  const view = (bottomBar: NavigationSplitViewProps["bottomBar"]) => (
    <NavigationSplitView skipLinkLabel="Skip to content" bottomBar={bottomBar}>
      Document
    </NavigationSplitView>
  )
  const { container, rerender } = render(view({}))
  const bar = () => container.querySelector(".lq-adaptive-navigation")
  expect(bar()).toHaveAttribute("data-navigation-only", "true")
  for (const slot of ["start", "center", "end", "sidebar"]) {
    rerender(view({ [slot]: "Tools" }))
    expect(bar()).not.toHaveAttribute("data-navigation-only")
  }
})
