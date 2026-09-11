import { runAxeUnit } from "../../test-utils/axe-unit"
import "../../test-utils/adaptive-browser"
import { fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { expect, it, vi } from "vitest"
import { AppBar } from "./app-bar"

it("forwards the root ref and preserves child handlers and state", () => {
  const ref = createRef<HTMLElement>()
  const change = vi.fn()
  const { rerender } = render(
    <AppBar
      ref={ref}
      placement="top"
      slots={{ start: <input aria-label="Draft" defaultValue="seed" onChange={change} /> }}
    />,
  )
  const field = screen.getByLabelText("Draft")
  fireEvent.change(field, { target: { value: "edited" } })
  rerender(
    <AppBar
      ref={ref}
      placement="top"
      slots={{ start: <input aria-label="Draft" defaultValue="seed" onChange={change} /> }}
    />,
  )
  expect(screen.getByLabelText("Draft")).toBe(field)
  expect(field).toHaveValue("edited")
  expect(change).toHaveBeenCalledTimes(1)
  expect(ref.current).toContainElement(field)
})

it("provides accessible semantics for composed content", async () => {
  const { container } = render(<AppBar placement="top" slots={{ start: <button type="button">Back</button> }} />)
  expect(await runAxeUnit(container)).toEqual([])
})
