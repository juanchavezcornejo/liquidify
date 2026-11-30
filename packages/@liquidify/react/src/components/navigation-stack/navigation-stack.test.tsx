import { act, fireEvent, render, screen } from "@testing-library/react"
import { createRef, useState } from "react"
import { afterEach, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { NavigationStack, type NavigationStackController } from "./navigation-stack"

const key = (value: string) => value
const destination = (name: string, navigation: NavigationStackController<string>) => (
  <>
    <h2 tabIndex={-1}>{name}</h2>
    <button type="button" onClick={() => navigation.push("Grandchild")}>
      Push
    </button>
    <button type="button" onClick={() => navigation.replace("Replacement")}>
      Replace
    </button>
    <button type="button" onClick={navigation.popToRoot}>
      Root
    </button>
  </>
)
const root = (navigation: NavigationStackController<string>) => (
  <button type="button" onClick={() => navigation.push("Child")}>
    <span>Open child</span>
  </button>
)
it("preserves root state, inertness and pointer-invoker focus across back", () => {
  render(
    <>
      <button type="button">Previous control</button>
      <NavigationStack backLabel={"Back"} getDestinationKey={key} renderDestination={destination}>
        {root}
      </NavigationStack>
    </>,
  )
  const previous = screen.getByRole("button", { name: "Previous control" })
  const opener = screen.getByRole("button", { name: "Open child" })
  previous.focus()
  fireEvent.pointerDown(required(opener.querySelector("span")), { button: 0 })
  fireEvent.click(required(opener.querySelector("span")))
  expect(opener.closest("[inert]")).not.toBeNull()
  expect(screen.getByRole("heading", { name: "Child" })).toHaveFocus()
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  expect(opener).toHaveFocus()
  expect(screen.queryByRole("heading", { name: "Child" })).toBeNull()
})
it("supports controlled rejection and external history changes without writing its own path", () => {
  const onChange = vi.fn()
  const { rerender } = render(
    <NavigationStack
      backLabel={"Back"}
      value={[]}
      onChange={onChange}
      getDestinationKey={key}
      renderDestination={destination}
    >
      {root}
    </NavigationStack>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Open child" }))
  expect(onChange).toHaveBeenCalledExactlyOnceWith(["Child"])
  expect(screen.queryByRole("heading")).toBeNull()
  rerender(
    <NavigationStack
      backLabel={"Back"}
      value={["Restored"]}
      onChange={onChange}
      getDestinationKey={key}
      renderDestination={destination}
    >
      {root}
    </NavigationStack>,
  )
  expect(screen.getByRole("heading", { name: "Restored" })).toHaveFocus()
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  expect(onChange).toHaveBeenLastCalledWith([])
  expect(screen.getByRole("heading", { name: "Restored" })).toBeVisible()
  rerender(
    <NavigationStack
      backLabel={"Back"}
      value={[]}
      onChange={onChange}
      getDestinationKey={key}
      renderDestination={destination}
    >
      {root}
    </NavigationStack>,
  )
  expect(screen.getByRole("button", { name: "Open child" })).toBeVisible()
})
it("supports replace, pop to root and ignores changed uncontrolled defaults", () => {
  const onChange = vi.fn()
  const { rerender } = render(
    <NavigationStack
      backLabel={"Back"}
      defaultValue={["Initial"]}
      onChange={onChange}
      getDestinationKey={key}
      renderDestination={destination}
    >
      {root}
    </NavigationStack>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Replace" }))
  expect(onChange).toHaveBeenLastCalledWith(["Replacement"])
  expect(screen.getByRole("heading", { name: "Replacement" })).toHaveFocus()
  rerender(
    <NavigationStack
      backLabel={"Back"}
      defaultValue={["Ignored"]}
      onChange={onChange}
      getDestinationKey={key}
      renderDestination={destination}
    >
      {root}
    </NavigationStack>,
  )
  expect(screen.queryByRole("heading", { name: "Ignored" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Push" }))
  expect(onChange).toHaveBeenLastCalledWith(["Replacement", "Grandchild"])
  fireEvent.click(screen.getByRole("button", { name: "Root" }))
  expect(onChange).toHaveBeenLastCalledWith([])
})
it("preserves stable destination identity when the parent rebuilds value objects", () => {
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  function Stateful() {
    const [count, setCount] = useState(0)
    return (
      <button type="button" onClick={() => setCount(count + 1)}>
        Count {count}
      </button>
    )
  }
  const { rerender } = render(
    <NavigationStack
      backLabel={"Back"}
      value={[{ id: "same" }]}
      getDestinationKey={(item) => item.id}
      renderDestination={() => <Stateful />}
    >
      Root
    </NavigationStack>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Count 0" }))
  rerender(
    <NavigationStack
      backLabel={"Back"}
      value={[{ id: "same" }]}
      getDestinationKey={(item) => item.id}
      renderDestination={() => <Stateful />}
    >
      Root
    </NavigationStack>,
  )
  expect(screen.getByRole("button", { name: "Count 1" })).toBeVisible()
})
it("forwards native root attributes, events and ref", () => {
  const ref = createRef<HTMLDivElement>()
  const onClickCapture = vi.fn()
  const { unmount } = render(
    <NavigationStack
      backLabel={"Back"}
      ref={ref}
      aria-label="Hierarchy"
      onClickCapture={onClickCapture}
      getDestinationKey={key}
      renderDestination={destination}
    >
      {root}
    </NavigationStack>,
  )
  expect(ref.current).toHaveAttribute("aria-label", "Hierarchy")
  fireEvent.click(screen.getByRole("button", { name: "Open child" }))
  expect(onClickCapture).toHaveBeenCalledOnce()
  unmount()
  expect(ref.current).toBeNull()
})

it("unmounts popped screens after their exit and never revives them on a repeated push", async () => {
  const { waitFor } = await import("@testing-library/react")
  const dispose = vi.fn()
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  function Destination() {
    const [count, setCount] = useState(0)
    return (
      <button
        type="button"
        onClick={() => setCount(count + 1)}
        ref={(node) => {
          if (node === null) dispose()
        }}
      >
        Count {count}
      </button>
    )
  }
  render(
    <NavigationStack<string> backLabel={"Back"} getDestinationKey={key} renderDestination={() => <Destination />}>
      {root}
    </NavigationStack>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Open child" }))
  fireEvent.click(screen.getByRole("button", { name: "Count 0" }))
  fireEvent.click(screen.getByRole("button", { name: "Back" }))
  await waitFor(() => expect(screen.queryByText("Count 1")).toBeNull())
  expect(dispose).toHaveBeenCalled()
  fireEvent.click(screen.getByRole("button", { name: "Open child" }))
  expect(screen.getByRole("button", { name: "Count 0" })).toBeVisible()
})

it("gives duplicate destinations independent instances and render slots current controller state", () => {
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  function Destination({ navigation }: { navigation: NavigationStackController<string> }) {
    const [count, setCount] = useState(0)
    return (
      <>
        <button type="button" onClick={() => setCount(count + 1)}>
          Count {count}
        </button>
        <button type="button" onClick={() => navigation.push("Child")}>
          Duplicate
        </button>
      </>
    )
  }
  render(
    <NavigationStack<string>
      getDestinationKey={key}
      renderDestination={(_, navigation) => <Destination navigation={navigation} />}
      header={(navigation) => <output>Depth {navigation.depth}</output>}
      backButton={(navigation) => (
        <button type="button" onClick={navigation.back}>
          Custom back
        </button>
      )}
    >
      {root}
    </NavigationStack>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Open child" }))
  fireEvent.click(screen.getByRole("button", { name: "Count 0" }))
  fireEvent.click(screen.getByRole("button", { name: "Duplicate" }))
  expect(screen.getByText("Depth 2")).toBeVisible()
  expect(screen.getByRole("button", { name: "Count 0" })).toBeVisible()
  fireEvent.click(screen.getByRole("button", { name: "Custom back" }))
  expect(screen.getByRole("button", { name: "Count 1" })).toBeVisible()
})

it("forwards keyboard capture without navigating before the native control activates", () => {
  const onKeyDownCapture = vi.fn()
  const onChange = vi.fn()
  render(
    <NavigationStack
      backLabel={"Back"}
      getDestinationKey={key}
      renderDestination={destination}
      onKeyDownCapture={onKeyDownCapture}
      onChange={onChange}
    >
      {root}
    </NavigationStack>,
  )
  const opener = screen.getByRole("button", { name: "Open child" })
  opener.focus()
  fireEvent.keyDown(opener, { key: "Enter" })
  expect(onKeyDownCapture).toHaveBeenCalledOnce()
  expect(onChange).not.toHaveBeenCalled()
  expect(opener).toHaveFocus()
  fireEvent.click(opener)
  expect(onChange).toHaveBeenCalledExactlyOnceWith(["Child"])
})

it("exposes accessible root and destination navigation controls", async () => {
  const { container } = render(
    <NavigationStack<string>
      backLabel={"Back"}
      getDestinationKey={(value) => value}
      renderDestination={(value) => <h2 tabIndex={-1}>{value}</h2>}
    >
      {(navigation) => (
        <button type="button" onClick={() => navigation.push("Chapter")}>
          Open chapter
        </button>
      )}
    </NavigationStack>,
  )
  expect(await runAxeUnit(container)).toEqual([])
  fireEvent.click(screen.getByRole("button", { name: "Open chapter" }))
  expect(await runAxeUnit(container)).toEqual([])
})

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error("Expected fixture value to exist")
  return value
}

afterEach(() => vi.useRealTimers())

it("focuses an owned heading after a nested current screen and skips nested headings", () => {
  const inner = (
    <NavigationStack backLabel={"Back"} getDestinationKey={String} renderDestination={String}>
      <h3 tabIndex={-1}>Inner heading</h3>
    </NavigationStack>
  )
  render(
    <NavigationStack<string>
      backLabel={"Back"}
      getDestinationKey={String}
      renderDestination={() => (
        <>
          {inner}
          <h2 tabIndex={-1}>Outer destination</h2>
        </>
      )}
    >
      {(navigation) => (
        <>
          {inner}
          <button type="button" onClick={() => navigation.push("next")}>
            Push outer
          </button>
        </>
      )}
    </NavigationStack>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Push outer" }))
  expect(screen.getByRole("heading", { name: "Outer destination" })).toHaveFocus()
})

it("falls back to the owned screen when only nested headings exist", () => {
  render(
    <NavigationStack<string>
      backLabel={"Back"}
      getDestinationKey={String}
      renderDestination={() => (
        <NavigationStack backLabel={"Back"} getDestinationKey={String} renderDestination={String}>
          <h3 tabIndex={-1}>Nested only</h3>
        </NavigationStack>
      )}
    >
      {(navigation) => (
        <button type="button" onClick={() => navigation.push("next")}>
          Push outer
        </button>
      )}
    </NavigationStack>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Push outer" }))
  const heading = screen.getByRole("heading", { name: "Nested only" })
  expect(heading.closest(".lq-navigation-stack")?.parentElement).toHaveFocus()
})

it("times and cancels its own exit without borrowing a nested screen duration", () => {
  vi.useFakeTimers()
  vi.spyOn(globalThis, "getComputedStyle").mockImplementation(
    (element) =>
      ({
        transitionDuration: element.getAttribute("data-testid") === "nested-exit" ? "3s" : "30ms",
      }) as CSSStyleDeclaration,
  )
  let navigation: NavigationStackController<string> | undefined
  const view = render(
    <NavigationStack<string>
      defaultValue={["First"]}
      getDestinationKey={String}
      backButton={null}
      header={(controller) => {
        navigation = controller
        return null
      }}
      renderDestination={(value) => <p>{value}</p>}
    >
      <div className="lq-navigation-stack">
        <div data-position="next" data-testid="nested-exit">
          Nested outgoing screen
        </div>
      </div>
    </NavigationStack>,
  )
  act(() => navigation?.back())
  act(() => vi.advanceTimersByTime(29))
  expect(screen.getByText("First")).toBeInTheDocument()
  act(() => vi.advanceTimersByTime(1))
  expect(screen.queryByText("First")).toBeNull()
  act(() => navigation?.push("Second"))
  act(() => navigation?.back())
  const activeTimers = vi.getTimerCount()
  view.unmount()
  expect(vi.getTimerCount()).toBeLessThan(activeTimers)
  vi.restoreAllMocks()
})
