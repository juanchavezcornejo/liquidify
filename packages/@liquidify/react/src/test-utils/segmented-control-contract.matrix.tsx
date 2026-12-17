import { act, createEvent, fireEvent, render, screen } from "@testing-library/react"
import type { ReactElement } from "react"
import { describe, expect, it, vi } from "vitest"

interface Item {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
}
interface FixtureProps {
  readonly items: readonly Item[]
  readonly value: string
  readonly disabled?: boolean
  readonly onChange: (next: string) => void
}

/** Common contract assertions without merging the controls' distinct public APIs. */
export const describeSegmentedControlContract = (
  name: string,
  control: (props: FixtureProps) => ReactElement,
): void => {
  describe(`${name} — shared P3 segmented contract`, () => {
    const items: readonly Item[] = [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Bravo", disabled: true },
      { value: "c", label: "Charlie" },
    ]
    it("skips disabled options while preserving a rejected controlled selection", () => {
      const onChange = vi.fn()
      render(control({ items, value: "a", onChange }))
      fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "ArrowRight" })
      expect(onChange).toHaveBeenCalledExactlyOnceWith("c")
      expect((screen.getByRole("radio", { name: "Alpha" }) as HTMLInputElement).checked).toBe(true)
      expect((screen.getByRole("radio", { name: "Charlie" }) as HTMLInputElement).checked).toBe(false)
    })
    it("repairs keyboard entry after removal without emitting a new selection", () => {
      const onChange = vi.fn()
      const view = render(control({ items, value: "a", onChange }))
      view.rerender(control({ items: items.slice(1), value: "a", onChange }))
      const target = screen.getByRole("radiogroup").querySelector('input[tabindex="0"]')
      expect(target).toBe(screen.getByRole("radio", { name: "Charlie" }))
      expect(onChange).not.toHaveBeenCalled()
    })
    it("keeps all-disabled collections out of Tab order", () => {
      const onChange = vi.fn()
      render(control({ items: items.map((item) => ({ ...item, disabled: true })), value: "a", onChange }))
      expect(screen.getByRole("radiogroup").querySelectorAll('input[tabindex="0"]')).toHaveLength(0)
      fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "End" })
      expect(onChange).not.toHaveBeenCalled()
    })
    it("does not navigate while the whole control is disabled", () => {
      const onChange = vi.fn()
      render(control({ items, value: "a", disabled: true, onChange }))
      fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "ArrowRight" })
      expect(onChange).not.toHaveBeenCalled()
      expect(screen.getByRole("radiogroup").querySelectorAll('input[tabindex="0"]')).toHaveLength(0)
    })
    it("retargets the selected indicator after resizing without requesting another value", () => {
      const callbacks: ResizeObserverCallback[] = []
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: ResizeObserverCallback) {
            callbacks.push(callback)
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      )
      try {
        let width = 300
        vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
          () =>
            ({
              x: 0,
              y: 0,
              left: 0,
              top: 0,
              right: width,
              bottom: 32,
              width,
              height: 32,
              toJSON: () => ({}),
            }) as DOMRect,
        )
        const onChange = vi.fn()
        const { container } = render(control({ items, value: "c", onChange }))
        const indicator = container.querySelector<HTMLElement>('[style*="--lq-lens-x"]')
        if (!indicator) throw new Error("Expected a selected indicator")
        expect(Number.parseFloat(indicator.style.getPropertyValue("--lq-lens-x"))).toBe(200)
        act(() => {
          for (const callback of callbacks) callback([], {} as ResizeObserver)
        })
        width = 600
        act(() => {
          for (const callback of callbacks) callback([], {} as ResizeObserver)
        })
        expect(Number.parseFloat(indicator.style.getPropertyValue("--lq-lens-x"))).toBe(400)
        expect(onChange).not.toHaveBeenCalled()
      } finally {
        vi.unstubAllGlobals()
      }
    })
    it("keeps the original pointer in control and requests a rejected drag target only once", () => {
      const onChange = vi.fn()
      render(control({ items, value: "a", onChange }))
      const group = screen.getByRole("radiogroup")
      const send = (
        kind: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel",
        id: number,
        x: number,
        button = 0,
      ) => {
        const event = createEvent[kind](group)
        Object.defineProperties(event, { pointerId: { value: id }, clientX: { value: x }, button: { value: button } })
        fireEvent(group, event)
      }
      send("pointerDown", 1, 250, 2)
      send("pointerDown", 2, 50)
      send("pointerDown", 3, 250)
      send("pointerMove", 3, 250)
      send("pointerUp", 3, 250)
      send("pointerCancel", 3, 250)
      expect(onChange).not.toHaveBeenCalled()
      send("pointerMove", 2, 150)
      expect(onChange).not.toHaveBeenCalled()
      send("pointerMove", 2, 350)
      expect(onChange).toHaveBeenCalledExactlyOnceWith("c")
      send("pointerMove", 2, 250)
      send("pointerUp", 2, 250)
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(screen.getByRole("radio", { name: "Alpha" })).toBeChecked()
    })
    it.each(["pointerCancel", "lostPointerCapture"] as const)(
      "releases capture on %s and rejects its trailing native click",
      (kind) => {
        const onChange = vi.fn()
        render(control({ items, value: "a", onChange }))
        const group = screen.getByRole("radiogroup")
        const release = vi.fn()
        Object.defineProperties(group, {
          hasPointerCapture: { configurable: true, value: () => true },
          releasePointerCapture: { configurable: true, value: release },
        })
        const down = createEvent.pointerDown(group)
        Object.defineProperties(down, { pointerId: { value: 7 }, clientX: { value: 50 }, button: { value: 0 } })
        fireEvent(group, down)
        const cancel = createEvent[kind](group)
        Object.defineProperty(cancel, "pointerId", { value: 7 })
        fireEvent(group, cancel)
        expect(release).toHaveBeenCalledWith(7)
        const label = screen.getByRole("radio", { name: "Charlie" }).closest("label")
        if (!label) throw new Error("Expected a segment label")
        const click = createEvent.click(label, { detail: 1 })
        Object.defineProperty(click, "pointerId", { value: 7 })
        expect(fireEvent(label, click)).toBe(false)
        expect(onChange).not.toHaveBeenCalled()
        expect((screen.getByRole("radio", { name: "Alpha" }) as HTMLInputElement).checked).toBe(true)
      },
    )
    it("suppresses auxiliary clicks and settles a completed pointer press", () => {
      vi.useFakeTimers()
      try {
        const onChange = vi.fn()
        render(control({ items, value: "a", onChange }))
        const group = screen.getByRole("radiogroup")
        expect(fireEvent(group, new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }))).toBe(false)
        for (const kind of ["pointerDown", "pointerUp"] as const) {
          const event = createEvent[kind](group)
          Object.defineProperties(event, { pointerId: { value: 3 }, clientX: { value: 50 }, button: { value: 0 } })
          fireEvent(group, event)
        }
        act(() => vi.advanceTimersByTime(0))
        expect(onChange).not.toHaveBeenCalled()
        expect((screen.getByRole("radio", { name: "Alpha" }) as HTMLInputElement).checked).toBe(true)
      } finally {
        vi.useRealTimers()
      }
    })
  })
}
