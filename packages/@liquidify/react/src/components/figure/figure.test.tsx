// Mutation-Probe: primary/breakWord defaults, override precedence, ref cleanup and retained child identity.
import { fireEvent, render, screen } from "@testing-library/react"
import { createRef, StrictMode, useState } from "react"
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
  expect(screen.getByText("Diagram caption")).toHaveAttribute("data-color", "primary")
  expect(screen.getByText("Diagram caption")).toHaveAttribute("data-wrap", "breakWord")
})

it("preserves external associations and renders caption typography overrides", () => {
  const { rerender, container } = render(
    <>
      <span id="figure-name">External name</span>
      <Figure
        aria-labelledby="figure-name"
        caption={42}
        captionProps={{ variant: "caption", color: "secondary", wrap: "nowrap" }}
      >
        Media
      </Figure>
    </>,
  )
  expect(screen.getByRole("figure", { name: "External name" })).toBeInTheDocument()
  expect(screen.getByText("42")).toHaveAttribute("data-variant", "caption")
  expect(screen.getByText("42")).toHaveAttribute("data-color", "secondary")
  expect(screen.getByText("42")).toHaveAttribute("data-wrap", "nowrap")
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
  expect(container.querySelector("figcaption")).not.toHaveAttribute("data-wrap")
  expect(container.querySelector("figcaption")).not.toHaveAttribute("data-color")
})

it("keeps child identity and generated caption IDs across caption changes", () => {
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  function Child() {
    const [count, setCount] = useState(0)
    return (
      <button type="button" onClick={() => setCount(count + 1)}>
        Count {count}
      </button>
    )
  }
  const view = render(
    <StrictMode>
      <Figure caption="First">
        <Child />
      </Figure>
      <Figure caption={0}>Other</Figure>
    </StrictMode>,
  )
  const button = screen.getByRole("button")
  fireEvent.click(button)
  button.focus()
  const ids = [...view.container.querySelectorAll("figcaption")].map((node) => node.id)
  expect(new Set(ids).size).toBe(2)
  expect(screen.getByText("0")).toHaveAttribute("data-wrap", "breakWord")
  view.rerender(
    <StrictMode>
      <Figure caption={<em>Rich</em>}>
        <Child />
      </Figure>
      <Figure caption={0}>Other</Figure>
    </StrictMode>,
  )
  expect(screen.getByRole("button")).toBe(button)
  expect(button).toHaveTextContent("Count 1")
  expect(button).toHaveFocus()
  expect([...view.container.querySelectorAll("figcaption")].map((node) => node.id)).toEqual(ids)
})

it("balances React 19 callback ref cleanup and replacement in StrictMode", () => {
  let active = 0
  const callback = (node: HTMLElement) => {
    expect(node.tagName).toBe("FIGURE")
    active++
    return () => {
      active--
    }
  }
  const object = createRef<HTMLElement>()
  const view = render(
    <StrictMode>
      <Figure ref={callback} caption="Caption">
        Media
      </Figure>
    </StrictMode>,
  )
  expect(active).toBe(1)
  view.rerender(
    <StrictMode>
      <Figure ref={object}>Media</Figure>
    </StrictMode>,
  )
  expect(active).toBe(0)
  expect(object.current?.tagName).toBe("FIGURE")
  view.unmount()
  expect(object.current).toBeNull()
})

it("exposes accessible native content and labels", async () => {
  const { container } = render(
    <Figure caption="Layout diagram">
      <img src="diagram.svg" alt="Sidebar beside document" />
    </Figure>,
  )
  expect(await runAxeUnit(container)).toEqual([])
})
