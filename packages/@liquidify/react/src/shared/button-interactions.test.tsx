import { act, fireEvent, render, screen } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { describe, expect, it, vi } from "vitest"
import { Button } from "../components/button/button"
import { Link } from "../components/link/link"

const down = (node: Element, extra = {}) =>
  fireEvent.pointerDown(node, { pointerId: 1, pointerType: "mouse", button: 0, isPrimary: true, ...extra })
const up = (node: Element, extra = {}) =>
  fireEvent.pointerUp(node, { pointerId: 1, pointerType: "mouse", button: 0, ...extra })

describe("Button interaction observations", () => {
  it("reports held state independently of native click activation", () => {
    const press = vi.fn(),
      click = vi.fn()
    render(
      <Button aria-label="Save" onPress={press} onClick={click}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    down(button)
    expect(press.mock.calls).toEqual([[true]])
    expect(click).not.toHaveBeenCalled()
    up(button)
    expect(press.mock.calls).toEqual([[true], [false]])
    fireEvent.click(button)
    expect(click).toHaveBeenCalledTimes(1)
    expect(press.mock.calls).toEqual([[true], [false]])
  })

  it("reports boundary exit and re-entry, ignoring descendants and other pointers", () => {
    const press = vi.fn()
    render(
      <Button aria-label="Label" onPress={press}>
        <span>Label</span>
      </Button>,
    )
    const button = screen.getByRole("button")
    down(screen.getByText("Label"))
    fireEvent.pointerLeave(button, { pointerId: 2, pointerType: "mouse" })
    expect(press.mock.calls).toEqual([[true]])
    fireEvent.pointerLeave(button, { pointerId: 1, pointerType: "mouse" })
    fireEvent.pointerEnter(button, { pointerId: 1, pointerType: "mouse" })
    up(document.body)
    expect(press.mock.calls).toEqual([[true], [false], [true], [false]])
  })

  it.each([" ", "Enter"])("observes %j without repeats or synthesizing clicks", (key) => {
    const press = vi.fn(),
      click = vi.fn()
    render(
      <Button aria-label="Save" onPress={press} onClick={click}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    fireEvent.keyDown(button, { key })
    fireEvent.keyDown(button, { key, repeat: true })
    expect(press.mock.calls).toEqual([[true]])
    fireEvent.keyUp(button, { key })
    expect(press.mock.calls).toEqual([[true], [false]])
    expect(click).not.toHaveBeenCalled()
  })

  it("observes anchor Enter, leaving Space and custom-child semantics alone", () => {
    const press = vi.fn()
    const view = render(
      <Button aria-label="Go" as="a" href="#target" onPress={press}>
        Go
      </Button>,
    )
    const link = screen.getByRole("link")
    fireEvent.keyDown(link, { key: " " })
    fireEvent.keyUp(link, { key: " " })
    expect(press).not.toHaveBeenCalled()
    fireEvent.keyDown(link, { key: "Enter" })
    fireEvent.keyUp(link, { key: "Enter" })
    expect(press.mock.calls).toEqual([[true], [false]])
    view.rerender(
      <Button aria-label="Custom" asChild onPress={press}>
        <div>Custom</div>
      </Button>,
    )
    fireEvent.keyDown(screen.getByText("Custom"), { key: "Enter" })
    expect(press).toHaveBeenCalledTimes(2)
  })

  it("ignores secondary/nonprimary pointers and balances touch cancellation", () => {
    const press = vi.fn()
    render(
      <Button aria-label="Save" onPress={press}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    down(button, { button: 2 })
    down(button, { isPrimary: false })
    expect(press).not.toHaveBeenCalled()
    down(button, { pointerType: "touch" })
    fireEvent.pointerCancel(document.body, { pointerId: 1 })
    up(button)
    expect(press.mock.calls).toEqual([[true], [false]])
  })

  it.each(["disabled", "loading"] as const)(
    "cancels interrupted %s activation, but permits programmatic and fresh clicks",
    (flag) => {
      const press = vi.fn(),
        click = vi.fn()
      const view = render(
        <Button aria-label="Save" onPress={press} onClick={click}>
          Save
        </Button>,
      )
      const button = screen.getByRole("button")
      down(button)
      view.rerender(
        <Button loadingLabel="Loading" {...{ [flag]: true }} aria-label="Save" onPress={press} onClick={click}>
          Save
        </Button>,
      )
      view.rerender(
        <Button aria-label="Save" onPress={press} onClick={click}>
          Save
        </Button>,
      )
      expect(press.mock.calls).toEqual([[true], [false]])
      act(() => button.click())
      expect(click).toHaveBeenCalledTimes(1)
      up(button)
      expect(fireEvent.click(button, { detail: 1 })).toBe(false)
      expect(click).toHaveBeenCalledTimes(1)
      down(button)
      up(button)
      fireEvent.click(button, { detail: 1 })
      expect(click).toHaveBeenCalledTimes(2)
    },
  )

  it("keeps pointer/keyboard passthrough cancellation and balances on blur", () => {
    const press = vi.fn()
    const view = render(
      <Button
        aria-label="Save"
        onPress={press}
        onPointerDown={(e) => e.preventDefault()}
        onKeyDown={(e) => e.preventDefault()}
      >
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    down(button)
    fireEvent.keyDown(button, { key: " " })
    expect(press).not.toHaveBeenCalled()
    view.rerender(
      <Button aria-label="Save" onPress={press}>
        Save
      </Button>,
    )
    fireEvent.keyDown(button, { key: " " })
    fireEvent.blur(button)
    expect(press.mock.calls).toEqual([[true], [false]])
  })

  it("deduplicates hover, ignores touch, and resets when unavailable", () => {
    const hover = vi.fn()
    const view = render(
      <Button aria-label="Save" onHover={hover}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    fireEvent.pointerEnter(button, { pointerType: "touch" })
    fireEvent.pointerEnter(button, { pointerType: "mouse" })
    fireEvent.pointerEnter(button, { pointerType: "mouse" })
    view.rerender(
      <Button loadingLabel={"Loading"} aria-label="Save" loading onHover={hover}>
        Save
      </Button>,
    )
    fireEvent.pointerEnter(button, { pointerType: "mouse" })
    expect(hover.mock.calls).toEqual([[true], [false]])
    view.rerender(
      <Button aria-label="Save" onHover={hover}>
        Save
      </Button>,
    )
    fireEvent.pointerEnter(button, { pointerType: "pen" })
    fireEvent.pointerLeave(button, { pointerType: "pen" })
    expect(hover.mock.calls).toEqual([[true], [false], [true], [false]])
    expect(button).not.toHaveAttribute("onHover")
  })

  it("cleans active observations on replacement, unmount and window blur without ref churn", () => {
    const press = vi.fn(),
      hover = vi.fn(),
      ref = vi.fn()
    const view = render(
      <StrictMode>
        <Button aria-label="Save" ref={ref} onPress={press} onHover={hover}>
          Save
        </Button>
      </StrictMode>,
    )
    const button = screen.getByRole("button")
    const attachments = ref.mock.calls.length
    view.rerender(
      <StrictMode>
        <Button aria-label="Save" ref={ref} onPress={press} onHover={hover}>
          Save
        </Button>
      </StrictMode>,
    )
    expect(ref.mock.calls).toHaveLength(attachments)
    fireEvent.pointerEnter(button, { pointerType: "mouse" })
    down(button)
    fireEvent(window, new Event("blur"))
    expect(press.mock.calls).toEqual([[true], [false]])
    expect(hover.mock.calls).toEqual([[true], [false]])
    down(button)
    view.unmount()
    expect(press.mock.calls).toEqual([[true], [false], [true], [false]])
    up(document.body)
    expect(press).toHaveBeenCalledTimes(4)
  })

  it("does not invent held state for programmatic clicks; keeps typed refs and native cancellation", () => {
    const press = vi.fn(),
      click = vi.fn((e) => e.preventDefault()),
      ref = createRef<HTMLButtonElement>()
    render(
      <Button aria-label="Save" ref={ref} variant="glass" onClick={click} onPress={press}>
        Save
      </Button>,
    )
    act(() => ref.current?.click())
    expect(click).toHaveBeenCalledTimes(1)
    expect(press).not.toHaveBeenCalled()
    expect(ref.current).not.toHaveAttribute("data-pop")
  })
})

describe("Button interaction cancellation and composition", () => {
  it("uses actual bounds during captured touch movement and ignores unrelated pointers", () => {
    const press = vi.fn()
    render(
      <Button aria-label="Save" onPress={press}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 10, 100, 40))
    down(button, { pointerType: "touch" })
    fireEvent.pointerMove(document.body, { pointerId: 2, clientX: 500, clientY: 500 })
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: 500, clientY: 500 })
    fireEvent.pointerMove(document.body, { pointerId: 1, clientX: 20, clientY: 20 })
    up(document.body, { pointerId: 2 })
    expect(press.mock.calls).toEqual([[true], [false], [true]])
    up(document.body)
    expect(press.mock.calls).toEqual([[true], [false], [true], [false]])
  })

  it("composes native lost-capture and blur callbacks and never resumes a cancelled press on re-entry", () => {
    const press = vi.fn(),
      capture = vi.fn(),
      blur = vi.fn()
    render(
      <Button aria-label="Save" onPress={press} onLostPointerCapture={capture} onBlur={blur}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    down(button)
    fireEvent.lostPointerCapture(button, { pointerId: 2 })
    expect(press.mock.calls).toEqual([[true]])
    fireEvent.lostPointerCapture(button, { pointerId: 1 })
    fireEvent.pointerEnter(button, { pointerId: 1, pointerType: "mouse" })
    fireEvent.blur(button)
    expect(capture).toHaveBeenCalledTimes(2)
    expect(blur).toHaveBeenCalledTimes(1)
    expect(press.mock.calls).toEqual([[true], [false]])
  })

  it("balances active hover/press when the document becomes hidden", () => {
    const press = vi.fn(),
      hover = vi.fn()
    render(
      <Button aria-label="Save" onPress={press} onHover={hover}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    down(button)
    fireEvent.pointerEnter(button, { pointerType: "mouse" })
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false)
    fireEvent(document, new Event("visibilitychange"))
    expect(press.mock.calls).toEqual([[true]])
    hidden.mockReturnValue(true)
    fireEvent(document, new Event("visibilitychange"))
    expect(press.mock.calls).toEqual([[true], [false]])
    expect(hover.mock.calls).toEqual([[true], [false]])
    hidden.mockRestore()
  })

  it("releases hover listeners on exit and clears cancellation before an unrelated later click", () => {
    vi.useFakeTimers()
    try {
      const press = vi.fn(),
        hover = vi.fn(),
        click = vi.fn()
      const view = render(
        <Button aria-label="Save" onPress={press} onHover={hover} onClick={click}>
          Save
        </Button>,
      )
      const button = screen.getByRole("button")
      fireEvent.pointerEnter(button, { pointerType: "mouse" })
      fireEvent.pointerLeave(button, { pointerType: "mouse" })
      fireEvent.keyDown(button, { key: " " })
      fireEvent.keyUp(button, { key: "Escape" })
      expect(press.mock.calls).toEqual([[true]])
      view.rerender(
        <Button loadingLabel={"Loading"} aria-label="Save" loading onPress={press} onClick={click}>
          Save
        </Button>,
      )
      view.rerender(
        <Button aria-label="Save" onPress={press} onClick={click}>
          Save
        </Button>,
      )
      fireEvent.keyUp(button, { key: " " })
      act(() => vi.runAllTimers())
      fireEvent.click(button, { detail: 1 })
      expect(click).toHaveBeenCalledTimes(1)
      expect(hover.mock.calls).toEqual([[true], [false]])
    } finally {
      vi.useRealTimers()
    }
  })

  it("closes the old root's observation on replacement and preserves React 19 ref cleanup", () => {
    const press = vi.fn(),
      cleanup = vi.fn(),
      ref = vi.fn(() => cleanup)
    const view = render(
      <Button aria-label="Save" ref={ref} onPress={press}>
        Save
      </Button>,
    )
    down(screen.getByRole("button"))
    view.rerender(
      <Button aria-label="Go" asChild ref={ref} onPress={press}>
        <a href="#destination">Go</a>
      </Button>,
    )
    expect(press.mock.calls).toEqual([[true], [false]])
    expect(cleanup).toHaveBeenCalledTimes(1)
    view.unmount()
    expect(cleanup).toHaveBeenCalledTimes(2)
    expect(ref).toHaveBeenCalledTimes(2)
  })

  it("respects native pointer enter/leave handlers without swallowing their events", () => {
    const enter = vi.fn((e) => e.preventDefault()),
      leave = vi.fn(),
      hover = vi.fn()
    render(
      <Button aria-label="Save" onHover={hover} onPointerEnter={enter} onPointerLeave={leave}>
        Save
      </Button>,
    )
    const button = screen.getByRole("button")
    fireEvent.pointerEnter(button, { pointerType: "mouse" })
    fireEvent.pointerLeave(button, { pointerType: "mouse" })
    expect(enter).toHaveBeenCalledTimes(1)
    expect(leave).toHaveBeenCalledTimes(1)
    expect(hover).not.toHaveBeenCalled()
  })
})

it("ends held observation on element blur without swallowing a native pointer click", () => {
  const observe = vi.fn(),
    activate = vi.fn()
  render(
    <Button aria-label="Save" onPress={observe} onClick={activate}>
      Save
    </Button>,
  )
  const button = screen.getByRole("button", { name: "Save" })
  fireEvent.pointerDown(button, { pointerId: 1, button: 0, isPrimary: true })
  fireEvent.blur(button)
  fireEvent.pointerUp(button, { pointerId: 1, button: 0 })
  fireEvent.click(button, { detail: 1 })
  expect(observe.mock.calls).toEqual([[true], [false]])
  expect(activate).toHaveBeenCalledTimes(1)
})

it("still cancels activation after a held key loses focus", () => {
  const activate = vi.fn()
  render(
    <Button aria-label="Save" onClick={activate}>
      Save
    </Button>,
  )
  const button = screen.getByRole("button", { name: "Save" })
  fireEvent.keyDown(button, { key: " " })
  fireEvent.blur(button)
  fireEvent.keyUp(button, { key: " " })
  fireEvent.click(button, { detail: 1 })
  expect(activate).not.toHaveBeenCalled()
})

for (const variant of ["inline", "glass"] as const) {
  it(`keeps Button-only observation props off a composed ${variant} Link`, () => {
    const observe = vi.fn(),
      hover = vi.fn(),
      activate = vi.fn()
    const observationProps = { onPress: observe, onHover: hover }
    render(
      <Link {...observationProps} aria-label="Go" variant={variant} onClick={activate}>
        Go
      </Link>,
    )
    const button = screen.getByRole("button", { name: "Go" })
    fireEvent.pointerEnter(button, { pointerType: "mouse" })
    fireEvent.pointerDown(button, { pointerId: 1, button: 0, isPrimary: true })
    fireEvent.pointerUp(button, { pointerId: 1, button: 0 })
    fireEvent.click(button, { detail: 1 })
    expect(observe).not.toHaveBeenCalled()
    expect(hover).not.toHaveBeenCalled()
    expect(activate).toHaveBeenCalledTimes(1)
  })
}
