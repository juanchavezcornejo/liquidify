import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, Fragment } from "react"
import { describe, expect, it, vi } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Button } from "../button/button"
import { ControlGroup } from "./control-group"

describe("ControlGroup", () => {
  it("keeps the root disabled styling hook aligned with effective nested state", () => {
    const content = (
      <ControlGroup label="Inner" disabled={false}>
        <Button aria-label="Undo">Undo</Button>
      </ControlGroup>
    )
    const { rerender } = render(
      <ControlGroup label="Outer" disabled>
        {content}
      </ControlGroup>,
    )
    for (const group of screen.getAllByRole("group")) {
      expect(group).toHaveAttribute("data-disabled", "true")
      expect(group).toBeDisabled()
    }

    rerender(<ControlGroup label="Outer">{content}</ControlGroup>)
    for (const group of screen.getAllByRole("group")) {
      expect(group).not.toHaveAttribute("data-disabled")
      expect(group).not.toBeDisabled()
    }
    expect(screen.getByRole("button", { name: "Undo" })).toBeEnabled()

    rerender(
      <ControlGroup label="Outer">
        <ControlGroup label="Inner" disabled>
          <Button aria-label="Undo">Undo</Button>
        </ControlGroup>
      </ControlGroup>,
    )
    expect(screen.getByRole("group", { name: "Outer" })).not.toHaveAttribute("data-disabled")
    expect(screen.getByRole("group", { name: "Inner" })).toHaveAttribute("data-disabled", "true")
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled()
  })

  it("supports Icon children and icon slots with independently named actions", () => {
    const press = vi.fn()
    render(
      <ControlGroup aria-label="Zoom">
        <Button
          aria-label="Decrease"
          leadingIcon={<Icon name="minus" glyph={<path d="M5 11h14v2H5z" />} />}
          onClick={press}
        />
        <Button aria-label="Increase" onClick={press}>
          <Icon name="plus" glyph={<path d="M5 11h6V5h2v6h6v2h-6v6h-2v-6H5z" />} />
        </Button>
      </ControlGroup>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Decrease" }))
    const icon = screen.getByRole("button", { name: "Increase" }).querySelector("svg")
    if (!icon) throw new Error("Expected Increase icon")
    fireEvent.click(icon)
    expect(press).toHaveBeenCalledTimes(2)
    expect(screen.getByRole("button", { name: "Decrease" })).toHaveAttribute("data-icon-only")
  })

  it("keeps separators enabled by default and makes them optional", () => {
    const { rerender } = render(
      <ControlGroup>
        <Button aria-label="Undo">Undo</Button>
        <Button aria-label="Redo">Redo</Button>
      </ControlGroup>,
    )
    expect(screen.getByRole("group")).toHaveAttribute("data-separators", "true")
    expect(screen.getByRole("group")).not.toHaveAttribute("data-prominent")
    rerender(
      <ControlGroup separators={false} prominent>
        <Button aria-label="Undo">Undo</Button>
        <Button aria-label="Redo">Redo</Button>
      </ControlGroup>,
    )
    expect(screen.getByRole("group")).toHaveAttribute("data-separators", "false")
    expect(screen.getByRole("group")).toHaveAttribute("data-prominent", "true")
  })

  it("prominent: successful child activation enlarges the shared surface, including Icon clicks", () => {
    const press = vi.fn()
    const { container } = render(
      <ControlGroup prominent>
        <Button aria-label="Add" onClick={press}>
          <Icon name="plus" glyph={<path d="M5 11h6V5h2v6h6v2h-6v6h-2v-6H5z" />} />
        </Button>
      </ControlGroup>,
    )
    const icon = container.querySelector("svg")
    if (!icon) throw new Error("Expected Add icon")
    fireEvent.click(icon)
    expect(press).toHaveBeenCalledTimes(1)
    expect(container.querySelector(".lq-control-group-surface")).toHaveAttribute("data-pop")
  })

  it("prominent: does not enlarge for cancelled, loading, disabled or non-action clicks", () => {
    const { container } = render(
      <ControlGroup prominent>
        <Button aria-label="Cancel" onClick={(e) => e.preventDefault()}>
          Cancel
        </Button>
        <Button loadingLabel={"Loading"} loading aria-label="Loading">
          Loading
        </Button>
        <Button aria-label="Disabled" disabled>
          Disabled
        </Button>
        <span>Content</span>
        <ControlGroup>
          <Button aria-label="Nested">Nested</Button>
        </ControlGroup>
      </ControlGroup>,
    )
    for (const name of ["Cancel", "Loading", "Disabled", "Nested"])
      fireEvent.click(screen.getByRole("button", { name }))
    fireEvent.click(screen.getByText("Content"))
    expect(container.querySelector(".lq-control-group-surface")).not.toHaveAttribute("data-pop")
  })

  it("prominent: disabled group never enlarges", () => {
    const { container } = render(
      <ControlGroup prominent disabled>
        <span>Content</span>
      </ControlGroup>,
    )
    fireEvent.click(screen.getByText("Content"))
    expect(container.querySelector(".lq-control-group-surface")).not.toHaveAttribute("data-pop")
  })
  it("idle: renders a named fieldset and forwards the semantic root ref", () => {
    const ref = createRef<HTMLFieldSetElement>()
    render(
      <ControlGroup label="History" ref={ref} className="custom">
        <Button aria-label="Undo">Undo</Button>
        <Button aria-label="Redo">Redo</Button>
      </ControlGroup>,
    )
    const group = screen.getByRole("group", { name: "History" })
    expect(group.tagName).toBe("FIELDSET")
    expect(ref.current).toBe(group)
    expect(group).toHaveClass("lq-control-group", "custom")
    expect(group).not.toHaveAttribute("tabindex")
    expect(screen.queryByRole("radiogroup")).toBeNull()
  })

  it("pressed: preserves independent activation and cancellation", () => {
    const undo = vi.fn()
    const redo = vi.fn()
    render(
      <ControlGroup aria-label="History">
        <Button aria-label="Undo" onClick={undo}>
          Undo
        </Button>
        <Button
          aria-label="Redo"
          onClick={(event) => {
            ;((e) => e.preventDefault())(event)
            if (!event.defaultPrevented) redo()
          }}
        >
          Redo
        </Button>
      </ControlGroup>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Undo" }))
    fireEvent.click(screen.getByRole("button", { name: "Redo" }))
    expect(undo).toHaveBeenCalledTimes(1)
    expect(redo).not.toHaveBeenCalled()
  })

  it("focused: uses native tab order, skips disabled children, and activates with Enter and Space", async () => {
    const user = userEvent.setup()
    const press = vi.fn()
    render(
      <ControlGroup aria-label="History">
        <Button aria-label="Undo" onClick={press}>
          Undo
        </Button>
        <Button aria-label="Unavailable" disabled>
          Unavailable
        </Button>
        <Button aria-label="Redo" onClick={press}>
          Redo
        </Button>
      </ControlGroup>,
    )
    await user.tab()
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus()
    await user.keyboard("{Enter}")
    await user.tab()
    expect(screen.getByRole("button", { name: "Redo" })).toHaveFocus()
    await user.keyboard(" ")
    expect(press).toHaveBeenCalledTimes(2)
  })

  it("inherits size and tint through wrappers without replacing child refs or handlers", () => {
    const ref = createRef<HTMLButtonElement>()
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Wrapped = () => (
      <Button aria-label="Wrapped" ref={ref}>
        Wrapped
      </Button>
    )
    render(
      <ControlGroup size="large" tint="indigo">
        <Fragment key="actions">
          <Wrapped />
          <Button aria-label="Override" size="small" tint="red" variant="bordered">
            Override
          </Button>
        </Fragment>
      </ControlGroup>,
    )
    expect(ref.current).toBe(screen.getByRole("button", { name: "Wrapped" }))
    expect(ref.current).toHaveAttribute("data-size", "large")
    expect(ref.current).toHaveAttribute("data-tint", "indigo")
    expect(ref.current).toHaveAttribute("data-variant", "plain")
    const override = screen.getByRole("button", { name: "Override" })
    expect(override).toHaveAttribute("data-size", "small")
    expect(override).toHaveAttribute("data-tint", "red")
    expect(override).toHaveAttribute("data-variant", "bordered")
  })

  it("disabled: ancestor state wins and rerender restores only enabled children", () => {
    const press = vi.fn()
    const content = (
      <>
        <Button aria-label="Undo" disabled={false} onClick={press}>
          Undo
        </Button>
        <Button aria-label="Redo" disabled>
          Redo
        </Button>
        <ControlGroup disabled={false}>
          <Button aria-label="Nested" onClick={press}>
            Nested
          </Button>
        </ControlGroup>
        <button type="button">Native</button>
      </>
    )
    const { rerender } = render(<ControlGroup disabled>{content}</ControlGroup>)
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "Undo" }))
    fireEvent.click(screen.getByRole("button", { name: "Nested" }))
    expect(press).not.toHaveBeenCalled()
    rerender(<ControlGroup>{content}</ControlGroup>)
    expect(screen.getByRole("button", { name: "Undo" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Nested" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Native" })).toBeEnabled()
  })

  it("disabled: suppresses asChild link navigation and both owner and child handlers", () => {
    const press = vi.fn()
    const click = vi.fn()
    render(
      <ControlGroup disabled>
        <Button aria-label="Open" asChild onClick={press}>
          <a href="/destination" onClick={click}>
            Open
          </a>
        </Button>
      </ControlGroup>,
    )
    const link = screen.getByRole("link")
    expect(link).toHaveAttribute("aria-disabled", "true")
    expect(fireEvent.click(link)).toBe(false)
    expect(press).not.toHaveBeenCalled()
    expect(click).not.toHaveBeenCalled()
  })

  it.each([undefined, null, false, true, ""])("does not render a dangling label for %s", (label) => {
    render(
      <ControlGroup label={label}>
        <Button aria-label="Undo">Undo</Button>
      </ControlGroup>,
    )
    expect(screen.getByRole("group")).not.toHaveAttribute("aria-labelledby")
  })

  it("honors explicit ARIA names and descriptions over the visible label", () => {
    render(
      <>
        <span id="name">External</span>
        <span id="description">History actions</span>
        <ControlGroup label="Visible" aria-label="Hidden" aria-labelledby="name" aria-describedby="description">
          <Button aria-label="Undo">Undo</Button>
        </ControlGroup>
      </>,
    )
    expect(screen.getByRole("group", { name: "External" })).toHaveAccessibleDescription("History actions")
  })

  it("supports aria-label without an automatic labelledby overriding it", () => {
    render(
      <ControlGroup label="Visible" aria-label="Hidden">
        <Button aria-label="Undo">Undo</Button>
      </ControlGroup>,
    )
    expect(screen.getByRole("group", { name: "Hidden" })).not.toHaveAttribute("aria-labelledby")
  })

  it("routes number labels through TextLabel and preserves custom label nodes", () => {
    const { rerender } = render(
      <ControlGroup label={0} labelProps={{ weight: "bold" }}>
        <Button aria-label="Undo">Undo</Button>
      </ControlGroup>,
    )
    expect(screen.getByRole("group", { name: "0" })).toBeInTheDocument()
    expect(screen.getByText("0")).toHaveClass("lq-text")
    rerender(
      <ControlGroup label={<span>Custom</span>}>
        <Button aria-label="Undo">Undo</Button>
      </ControlGroup>,
    )
    expect(screen.getByRole("group", { name: "Custom" })).toBeInTheDocument()
    expect(screen.getByText("Custom")).not.toHaveClass("lq-text")
  })

  it("nested groups inherit defaults but do not leak them to outside buttons", () => {
    render(
      <>
        <ControlGroup size="small" tint="green">
          <ControlGroup>
            <Button aria-label="Inner">Inner</Button>
          </ControlGroup>
        </ControlGroup>
        <Button aria-label="Outside">Outside</Button>
      </>,
    )
    expect(screen.getByRole("button", { name: "Inner" })).toHaveAttribute("data-size", "small")
    expect(screen.getByRole("button", { name: "Inner" })).toHaveAttribute("data-tint", "green")
    expect(screen.getByRole("button", { name: "Outside" })).toHaveAttribute("data-size", "regular")
    expect(screen.getByRole("button", { name: "Outside" })).toHaveAttribute("data-variant", "automatic")
    expect(screen.getByRole("button", { name: "Outside" })).not.toHaveAttribute("data-tint")
  })

  it("has no unit axe violations", async () => {
    const { container } = render(
      <ControlGroup label="History">
        <Button aria-label="Undo">Undo</Button>
        <Button aria-label="Redo">Redo</Button>
      </ControlGroup>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})
