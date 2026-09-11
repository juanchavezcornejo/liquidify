import "../../test-utils/adaptive-browser"
import { fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { expect, it, vi } from "vitest"
import { BarLayout } from "./bar-layout"

it("forwards the root ref and preserves child handlers and state", () => {
  const ref = createRef<HTMLDivElement>()
  const change = vi.fn()
  const { rerender } = render(
    <BarLayout ref={ref} start={<input aria-label="Draft" defaultValue="seed" onChange={change} />} />,
  )
  const field = screen.getByLabelText("Draft")
  fireEvent.change(field, { target: { value: "edited" } })
  rerender(<BarLayout ref={ref} start={<input aria-label="Draft" defaultValue="seed" onChange={change} />} />)
  expect(screen.getByLabelText("Draft")).toBe(field)
  expect(field).toHaveValue("edited")
  expect(change).toHaveBeenCalledTimes(1)
  expect(ref.current).toContainElement(field)
})
