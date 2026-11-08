import { render, screen } from "@testing-library/react"
import { createRef } from "react"
import { expect, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Heading } from "./heading"

it("preserves the Heading public semantic contract", () => {
  const ref = createRef<HTMLHeadingElement>()
  render(
    <Heading ref={ref} as="h4" variant="hero">
      Fourth level
    </Heading>,
  )
  expect(screen.getByRole("heading", { level: 4 })).toBe(ref.current)
  expect(ref.current).toHaveAttribute("data-responsive-style", "hero")
  expect(ref.current).toHaveClass("lq-text")
})

it("derives visual defaults from semantics while allowing independent variants", () => {
  const { rerender } = render(<Heading as="h1">Title</Heading>)
  expect(screen.getByRole("heading")).toHaveAttribute("data-responsive-style", "title")
  rerender(<Heading>Section</Heading>)
  expect(screen.getByRole("heading")).toHaveAttribute("data-responsive-style", "section")
  rerender(<Heading as="h5">Subsection</Heading>)
  expect(screen.getByRole("heading")).toHaveAttribute("data-responsive-style", "subsection")
  rerender(
    <Heading as="h2" variant="display">
      Display
    </Heading>,
  )
  expect(screen.getByRole("heading")).toHaveAttribute("data-leading", "tight")
  expect(screen.getByRole("heading")).toHaveAttribute("data-weight", "bold")
})

it("exposes accessible native content and labels", async () => {
  const { container } = render(<Heading as="h1">Document title</Heading>)
  expect(await runAxeUnit(container)).toEqual([])
})
