import { render, screen } from "@testing-library/react"
import { createRef } from "react"
import { expect, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Figure } from "./figure"

it("preserves the Figure public semantic contract", () => {
  const ref = createRef<HTMLElement>()
  render(
    <Figure ref={ref} id="diagram" caption="Diagram caption">
      <img src="x.svg" alt="Structure" />
    </Figure>,
  )
  expect(screen.getByRole("figure", { name: "Diagram caption" })).toBe(ref.current)
  expect(screen.getByText("Diagram caption")).toHaveAttribute("id", "diagram-caption")
  expect(screen.getByText("Diagram caption")).toHaveClass("lq-text")
})

it("preserves external associations and renders caption typography overrides", () => {
  const { rerender, container } = render(
    <>
      <span id="figure-name">External name</span>
      <Figure aria-labelledby="figure-name" caption={42} captionProps={{ variant: "caption", color: "primary" }}>
        Media
      </Figure>
    </>,
  )
  expect(screen.getByRole("figure", { name: "External name" })).toBeInTheDocument()
  expect(screen.getByText("42")).toHaveAttribute("data-variant", "caption")
  rerender(<Figure>Media</Figure>)
  expect(container.querySelector("figcaption")).toBeNull()
  expect(screen.getByRole("figure")).not.toHaveAttribute("aria-labelledby")
})

it("preserves explicit figure labels and rich captions without nested Text", () => {
  const { container } = render(
    <Figure aria-label="Diagram" caption={<em>Caption</em>} captionProps={{ color: "primary" }}>
      <img src="x.svg" alt="Structure" />
    </Figure>,
  )
  expect(screen.getByRole("figure", { name: "Diagram" })).toBeInTheDocument()
  expect(container.querySelector("figcaption em")).toHaveTextContent("Caption")
  expect(container.querySelector("figcaption .lq-text")).toBeNull()
})

it("exposes accessible native content and labels", async () => {
  const { container } = render(
    <Figure caption="Layout diagram">
      <img src="diagram.svg" alt="Sidebar beside document" />
    </Figure>,
  )
  expect(await runAxeUnit(container)).toEqual([])
})
