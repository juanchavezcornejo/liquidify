/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, Fragment } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Sidebar } from "./sidebar"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("Sidebar", () => {
  it("clips scrolling rows beneath a sticky header and clears the clip when the scroll owner changes", () => {
    const disconnect = vi.fn()
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect = disconnect
      },
    )
    const view = (scrollArea: "sidebar" | "content", sticky = true) => (
      <Sidebar scrollArea={scrollArea}>
        <Sidebar.Header sticky={sticky}>Workspace</Sidebar.Header>
        <Sidebar.Item aria-label="All items" value="all">
          All items
        </Sidebar.Item>
      </Sidebar>
    )
    const { container, rerender } = render(view("sidebar"))
    const root = screen.getByRole("navigation")
    const header = screen.getByText("Workspace")
    const content = container.querySelector<HTMLElement>(".lq-sidebar-content")
    if (!content) throw new Error("Sidebar content is missing")
    vi.spyOn(header, "getBoundingClientRect").mockReturnValue({ bottom: 80 } as DOMRect)
    vi.spyOn(content, "getBoundingClientRect").mockReturnValue({ top: 24 } as DOMRect)
    fireEvent.scroll(root)
    expect(content.style.getPropertyValue("--lq-sidebar-content-clip-top")).toBe("56px")
    rerender(view("content"))
    expect(disconnect).toHaveBeenCalled()
    fireEvent.scroll(root)
    expect(content.style.getPropertyValue("--lq-sidebar-content-clip-top")).toBe("")
    rerender(view("sidebar", false))
    fireEvent.scroll(root)
    expect(content.style.getPropertyValue("--lq-sidebar-content-clip-top")).toBe("")
    rerender(view("sidebar"))
    expect(content.style.getPropertyValue("--lq-sidebar-content-clip-top")).toBe("56px")
  })
  it("has no blocking accessibility violations across selection, disclosure and disabled links", async () => {
    const { container } = render(
      <Sidebar aria-label="Accessible navigation" defaultValue="selected">
        <Sidebar.Section label="Documentation">
          <Sidebar.Item aria-label="Overview" value="selected">
            Overview
          </Sidebar.Item>
          <Sidebar.Group aria-label="Components" label="Components" defaultExpanded>
            <Sidebar.Item aria-label="Nested destination" value="nested" href="#nested">
              Nested destination
            </Sidebar.Item>
          </Sidebar.Group>
          <Sidebar.Item aria-label="Unavailable destination" value="disabled" href="#disabled" disabled>
            Unavailable destination
          </Sidebar.Item>
        </Sidebar.Section>
      </Sidebar>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("uses a null controlled value without falling back to the default", () => {
    render(
      <Sidebar value={null} defaultValue="a">
        <Sidebar.Item aria-label="Alpha" value="a">
          Alpha
        </Sidebar.Item>
      </Sidebar>,
    )
    expect(screen.getByRole("button", { name: "Alpha" })).not.toHaveAttribute("aria-current")
  })

  it("forwards button refs and hides decorative icons from the accessible name", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Sidebar>
        <Sidebar.Item aria-label="Alpha" ref={ref} value="a" icon={<span>decorative</span>}>
          Alpha
        </Sidebar.Item>
      </Sidebar>,
    )
    expect(ref.current).toBe(screen.getByRole("button", { name: "Alpha" }))
    expect(screen.getByText("decorative").closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it("forwards its semantic ref, accessible name, slots and native attributes", () => {
    const ref = createRef<HTMLElement>()
    render(
      <Sidebar ref={ref} aria-label="Library" data-testid="root">
        <Sidebar.Header>Workspace</Sidebar.Header>
        <Sidebar.Section label="Explore">
          <Sidebar.Item aria-label="All items" value="all">
            All items
          </Sidebar.Item>
        </Sidebar.Section>
        <Sidebar.Footer>Account</Sidebar.Footer>
      </Sidebar>,
    )
    expect(ref.current).toBe(screen.getByRole("navigation", { name: "Library" }))
    expect(ref.current).toHaveAttribute("data-testid", "root")
    expect(screen.getByText("Workspace")).toBeVisible()
    expect(screen.getByText("Explore")).toBeVisible()
    expect(screen.getByText("Account")).toBeVisible()
    expect(screen.getByRole("button", { name: "All items" })).not.toHaveAttribute("aria-current")
  })

  it("selects uncontrolled items and suppresses unchanged selections", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Sidebar defaultValue="a" onChange={onChange}>
        <Sidebar.Item aria-label="Alpha" value="a">
          Alpha
        </Sidebar.Item>
        <Sidebar.Item aria-label="Beta" value="b">
          Beta
        </Sidebar.Item>
      </Sidebar>,
    )
    const a = screen.getByRole("button", { name: "Alpha" })
    const b = screen.getByRole("button", { name: "Beta" })
    expect(a).toHaveAttribute("aria-current", "true")
    await user.click(a)
    expect(onChange).not.toHaveBeenCalled()
    await user.click(b)
    expect(onChange).toHaveBeenCalledExactlyOnceWith("b")
    expect(b).toHaveAttribute("aria-current", "true")
    expect(a).not.toHaveAttribute("aria-current")
  })

  it("requests controlled changes without mutating the controlled selection", () => {
    const onChange = vi.fn()
    const view = render(
      <Sidebar value="a" onChange={onChange}>
        <Sidebar.Item aria-label="Beta" value="b">
          Beta
        </Sidebar.Item>
      </Sidebar>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Beta" }))
    expect(onChange).toHaveBeenCalledWith("b")
    expect(screen.getByRole("button", { name: "Beta" })).not.toHaveAttribute("aria-current")
    view.rerender(
      <Sidebar value="b" onChange={onChange}>
        <Sidebar.Item aria-label="Beta" value="b">
          Beta
        </Sidebar.Item>
      </Sidebar>,
    )
    expect(screen.getByRole("button", { name: "Beta" })).toHaveAttribute("aria-current", "true")
  })

  it("disables buttons and links without selecting or navigating", () => {
    const onChange = vi.fn()
    render(
      <Sidebar onChange={onChange}>
        <Sidebar.Item aria-label="Unavailable" value="a" disabled>
          Unavailable
        </Sidebar.Item>
        <Sidebar.Item aria-label="Unavailable link" value="b" href="#disabled" disabled>
          Unavailable link
        </Sidebar.Item>
      </Sidebar>,
    )
    const button = screen.getByRole("button", { name: "Unavailable" })
    const link = screen.getByRole("link", { name: "Unavailable link" })
    expect(button).toBeDisabled()
    expect(link).toHaveAttribute("aria-disabled", "true")
    expect(link).not.toHaveAttribute("tabindex", "-1")
    fireEvent.click(button)
    expect(fireEvent.click(link)).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("preserves native link semantics and ignores modified or new-tab selection", () => {
    const onChange = vi.fn()
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Sidebar onChange={onChange}>
        <Sidebar.Item aria-label="Guide" ref={ref} value="guide" href="#guide">
          Guide
        </Sidebar.Item>
        <Sidebar.Item aria-label="New window" value="new" href="#new" target="_blank">
          New window
        </Sidebar.Item>
      </Sidebar>,
    )
    const link = screen.getByRole("link", { name: "Guide" })
    expect(ref.current).toBe(link)
    expect(link).toHaveAttribute("href", "#guide")
    for (const modifier of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) fireEvent.click(link, { [modifier]: true })
    fireEvent.click(link, { button: 1 })
    fireEvent.click(screen.getByRole("link", { name: "New window" }))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(link)
    expect(onChange).toHaveBeenCalledExactlyOnceWith("guide")
    expect(link).toHaveAttribute("aria-current", "page")
  })

  it.each(["_self", "_SELF", "_SeLf"])("selects native self-target links with target %s exactly once", (target) => {
    const onChange = vi.fn()
    render(
      <Sidebar defaultValue="initial" onChange={onChange}>
        <Sidebar.Item value="guide" href="#guide" target={target}>
          Guide
        </Sidebar.Item>
      </Sidebar>,
    )
    const link = screen.getByRole("link", { name: "Guide" })
    expect(link).toHaveAttribute("target", target)
    for (const modifier of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) fireEvent.click(link, { [modifier]: true })
    fireEvent.click(link, { button: 1 })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(link)
    expect(onChange).toHaveBeenCalledExactlyOnceWith("guide")
    expect(link).toHaveAttribute("aria-current", "page")
    fireEvent.click(link)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it.each(["_blank", "_BLANK", "_BlAnK"])("protects native blank-target links with target %s", (target) => {
    const onChange = vi.fn()
    render(
      <Sidebar onChange={onChange}>
        <Sidebar.Item value="guide" href="#guide" target={target} rel="external author">
          Guide
        </Sidebar.Item>
      </Sidebar>,
    )
    const link = screen.getByRole("link", { name: "Guide" })
    expect(link).toHaveAttribute("target", target)
    expect(link).toHaveAttribute("rel", "external author noopener noreferrer")
    fireEvent.click(link)
    expect(onChange).not.toHaveBeenCalled()
    expect(link).not.toHaveAttribute("aria-current")
  })

  it.each(["Reports", "reports", "_blanK", "_ſelf"])("preserves non-keyword target %s verbatim", (target) => {
    const onChange = vi.fn()
    render(
      <Sidebar onChange={onChange}>
        <Sidebar.Item value="guide" href="#guide" target={target} rel="author">
          Guide
        </Sidebar.Item>
      </Sidebar>,
    )
    const link = screen.getByRole("link", { name: "Guide" })
    expect(link).toHaveAttribute("target", target)
    expect(link).toHaveAttribute("rel", "author")
    fireEvent.click(link)
    expect(onChange).not.toHaveBeenCalled()
  })

  it.each(["_SELF", "_BLANK"])("suppresses disabled native target %s activation", (target) => {
    const onChange = vi.fn()
    render(
      <Sidebar onChange={onChange}>
        <Sidebar.Item value="guide" href="#guide" target={target} disabled>
          Guide
        </Sidebar.Item>
      </Sidebar>,
    )
    const link = screen.getByRole("link", { name: "Guide" })
    expect(fireEvent.click(link)).toBe(false)
    expect(fireEvent(link, new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 }))).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("blocks disabled auxiliary navigation but preserves enabled auxiliary navigation without selecting", () => {
    const onChange = vi.fn()
    render(
      <Sidebar onChange={onChange}>
        <Sidebar.Item aria-label="Enabled" value="enabled" href="#enabled">
          Enabled
        </Sidebar.Item>
        <Sidebar.Item aria-label="Disabled" value="disabled" href="#disabled" disabled>
          Disabled
        </Sidebar.Item>
      </Sidebar>,
    )
    const auxiliary = () => new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 })
    expect(fireEvent(screen.getByRole("link", { name: "Disabled" }), auxiliary())).toBe(false)
    expect(fireEvent(screen.getByRole("link", { name: "Enabled" }), auxiliary())).toBe(true)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("hoists header and footer slots through fragments", () => {
    render(
      <Sidebar>
        <Fragment key="layout-slots">
          <Sidebar.Header>Header slot</Sidebar.Header>
          <Sidebar.Item aria-label="Alpha" value="a">
            Alpha
          </Sidebar.Item>
          <Sidebar.Footer>Footer slot</Sidebar.Footer>
        </Fragment>
      </Sidebar>,
    )
    const nav = screen.getByRole("navigation")
    expect(nav.querySelector(":scope > .lq-sidebar-header")).toHaveTextContent("Header slot")
    expect(nav.querySelector(":scope > .lq-sidebar-footer")).toHaveTextContent("Footer slot")
    expect(nav.querySelector(".lq-sidebar-content")).toContainElement(screen.getByRole("button", { name: "Alpha" }))
  })

  it("supports independent nested disclosure and hides collapsed descendants", async () => {
    const onChange = vi.fn()
    const onExpandedChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Sidebar value="child" onChange={onChange}>
        <Sidebar.Group aria-label="Parent" label="Parent" onExpandedChange={onExpandedChange}>
          <Sidebar.Group aria-label="Nested" label="Nested" defaultExpanded>
            <Sidebar.Item aria-label="Child" value="child">
              Child
            </Sidebar.Item>
          </Sidebar.Group>
        </Sidebar.Group>
      </Sidebar>,
    )
    const parent = screen.getByRole("button", { name: "Parent" })
    expect(parent).toHaveAttribute("aria-expanded", "false")
    expect(document.getElementById(parent.getAttribute("aria-controls") ?? "")).not.toBeVisible()
    expect(screen.queryByRole("button", { name: "Child" })).not.toBeInTheDocument()
    await user.click(parent)
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(screen.getByRole("button", { name: "Child" })).toHaveAttribute("aria-current", "true")
    expect(screen.getByRole("button", { name: "Nested" })).toHaveAttribute("aria-expanded", "true")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("requests controlled expansion and restores descendant focus on external collapse", () => {
    const onExpandedChange = vi.fn()
    const content = (expanded: boolean) => (
      <Sidebar>
        <Sidebar.Group aria-label="Group" label="Group" expanded={expanded} onExpandedChange={onExpandedChange}>
          <Sidebar.Item aria-label="Child" value="child">
            Child
          </Sidebar.Item>
        </Sidebar.Group>
      </Sidebar>
    )
    const view = render(content(true))
    const trigger = screen.getByRole("button", { name: "Group" })
    fireEvent.click(trigger)
    expect(onExpandedChange).toHaveBeenCalledWith(false)
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    screen.getByRole("button", { name: "Child" }).focus()
    view.rerender(content(false))
    expect(trigger).toHaveFocus()
    expect(screen.queryByRole("button", { name: "Child" })).not.toBeInTheDocument()
  })

  it("preserves mounted descendant state across disclosure changes", async () => {
    const user = userEvent.setup()
    render(
      <Sidebar>
        <Sidebar.Group aria-label="Editor" label="Editor" defaultExpanded>
          <input aria-label="Draft" defaultValue="Original" />
        </Sidebar.Group>
      </Sidebar>,
    )
    const input = screen.getByRole("textbox", { name: "Draft" })
    await user.clear(input)
    await user.type(input, "Unsubmitted draft")
    const trigger = screen.getByRole("button", { name: "Editor" })
    await user.click(trigger)
    expect(input).not.toBeVisible()
    await user.click(trigger)
    expect(screen.getByRole("textbox", { name: "Draft" })).toBe(input)
    expect(input).toHaveValue("Unsubmitted draft")
  })
})
