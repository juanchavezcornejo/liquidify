import { fireEvent, render, screen } from "@testing-library/react"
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
  })
}
