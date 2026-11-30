import { runAxeUnit } from "../../test-utils/axe-unit"
import "../../test-utils/adaptive-browser"
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { Button } from "../button/button"
import { ExpandableBarRegion } from "./expandable-bar-region"

describeControlledStateContract<boolean>({
  componentName: "ExpandableBarRegion",
  propName: "open",
  initial: false,
  other: true,
  expectedRequest: true,
  element: ({ value, defaultValue, onChange }) => (
    <ExpandableBarRegion
      actionLabels={{ expand: "Expand actions", close: "Close actions" }}
      label="Actions"
      open={value}
      defaultOpen={defaultValue}
      onOpenChange={onChange}
      items={[]}
    />
  ),
  readValue: () => screen.getByRole("button").getAttribute("aria-expanded") === "true",
  requestChange: () => fireEvent.click(screen.getByRole("button")),
  ssrMarker: (value) => `data-open="${value}"`,
  silentInteractions: [
    {
      name: "cancelled trigger",
      element: (onChange) => (
        <ExpandableBarRegion
          actionLabels={{ expand: "Expand actions", close: "Close actions" }}
          label="Actions"
          onOpenChange={onChange}
          items={[]}
          trigger={(props) => <Button loadingLabel="Loading" {...props} onClick={(e) => e.preventDefault()} />}
        />
      ),
      interact: () => fireEvent.click(screen.getByRole("button")),
    },
  ],
})

describe("ExpandableBarRegion", () => {
  it("preserves application actions, field drafts, and independent open groups", () => {
    const press = vi.fn()
    render(
      <>
        <ExpandableBarRegion
          actionLabels={{ expand: "Expand first", close: "Close first" }}
          label="First"
          defaultOpen
          items={[
            {
              id: "stay",
              content: (
                <Button aria-label="Stay open" onClick={press}>
                  Stay open
                </Button>
              ),
            },
            { id: "field", content: <input aria-label="Draft" defaultValue="seed" /> },
          ]}
        />
        <ExpandableBarRegion
          actionLabels={{ expand: "Expand second", close: "Close second" }}
          label="Second"
          defaultOpen
          items={[]}
        />
      </>,
    )
    fireEvent.change(screen.getByLabelText("Draft"), { target: { value: "edited" } })
    fireEvent.click(screen.getByText("Stay open"))
    expect(press).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("button", { name: "Close first" })).toHaveAttribute("aria-expanded", "true")
    fireEvent.click(screen.getByRole("button", { name: "Close first" }))
    expect(screen.getByLabelText("Draft")).toHaveValue("edited")
    expect(screen.getByRole("button", { name: "Close second" })).toHaveAttribute("aria-expanded", "true")
  })

  it("lets only the selected handler request dismissal and restores focus after commitment", () => {
    render(
      <ExpandableBarRegion
        actionLabels={{ expand: "Expand actions", close: "Close actions" }}
        label="Actions"
        defaultOpen
        animated={false}
        items={[
          {
            id: "close",
            content: ({ close }) => (
              <Button aria-label="Finish" onClick={close}>
                Finish
              </Button>
            ),
          },
        ]}
      />,
    )
    const finish = screen.getByRole("button", { name: "Finish" })
    finish.focus()
    fireEvent.click(finish)
    expect(screen.getByRole("button", { name: "Expand actions" })).toHaveFocus()
  })

  it("lets descendants consume Escape and lets consumers cancel focus restoration", () => {
    const focus = vi.fn((event: Event) => event.preventDefault())
    render(
      <ExpandableBarRegion
        actionLabels={{ expand: "Expand actions", close: "Close actions" }}
        label="Actions"
        defaultOpen
        animated={false}
        onCloseAutoFocus={focus}
        items={[{ id: "edit", content: <input aria-label="Editor" onKeyDown={(e) => e.preventDefault()} /> }]}
      />,
    )
    const field = screen.getByLabelText("Editor")
    field.focus()
    fireEvent.keyDown(field, { key: "Escape" })
    expect(screen.getByRole("button", { name: "Close actions" })).toHaveAttribute("aria-expanded", "true")
    fireEvent.keyDown(screen.getByRole("group"), { key: "Escape" })
    expect(focus).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("button", { name: "Expand actions" })).not.toHaveFocus()
  })
})

it("provides accessible semantics for composed content", async () => {
  const { container } = render(
    <ExpandableBarRegion
      actionLabels={{ expand: "Expand actions", close: "Close actions" }}
      label="Actions"
      items={[{ id: "action", content: <Button aria-label="Action">Action</Button> }]}
      animated={false}
    />,
  )
  expect(await runAxeUnit(container)).toEqual([])
})

it("uses complete caller action labels verbatim while retaining the independent visible label", () => {
  render(
    <ExpandableBarRegion
      label="Mi Área"
      actionLabels={{ expand: "Abrir Mi Área", close: "Cerrar Mi Área" }}
      animated={false}
      items={[]}
    />,
  )
  const trigger = screen.getByRole("button", { name: "Abrir Mi Área" })
  expect(trigger).toHaveTextContent("Mi Área")
  fireEvent.click(trigger)
  expect(screen.getByRole("button", { name: "Cerrar Mi Área" })).toBe(trigger)
  expect(trigger).toHaveTextContent("Mi Área")
  expect(screen.getByRole("group", { name: "Mi Área" })).not.toHaveAttribute("actionLabels")
})

it("keeps custom trigger label overrides authoritative", () => {
  render(
    <ExpandableBarRegion
      label="Actions"
      actionLabels={{ expand: "Abrir", close: "Cerrar" }}
      items={[]}
      trigger={(props) => <Button loadingLabel="Loading" {...props} aria-label="Caller-owned action" />}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Caller-owned action" }))
  expect(screen.getByRole("button", { name: "Caller-owned action" })).toHaveAttribute("aria-expanded", "true")
})
