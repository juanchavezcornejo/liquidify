import { fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "../text/text"
import { List } from "./list"

describe("List", () => {
  it("rejects conflicting row modes and unsupported surface props at the type boundary", () => {
    // @ts-expect-error Selection and action are separate native elements.
    const mixed = <List.Item label="Docs" value="docs" onClick={() => {}} />
    const selection = (
      // @ts-expect-error Selection belongs to an explicitly selectable List.
      <List value="dark">
        <List.Section>
          <List.Item label="Dark" value="dark" />
        </List.Section>
      </List>
    )
    const material = (
      // @ts-expect-error A solid List does not expose a glass material knob.
      <List material="clear">
        <List.Section>
          <List.Item label="Version" />
        </List.Section>
      </List>
    )
    expect([mixed, selection, material]).toHaveLength(3)
  })
  it("reports invalid wrappers at the compound component boundary", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(
        <List>
          <div>Invalid section wrapper</div>
          <List.Section>
            <div>Invalid row wrapper</div>
          </List.Section>
        </List>,
      )
      expect(error).toHaveBeenCalledWith(expect.stringContaining("[List] Use direct List.Section children."))
      expect(error).toHaveBeenCalledWith(expect.stringContaining("[List.Section] Use direct List.Item children."))
    } finally {
      error.mockRestore()
    }
  })

  it("rejects a selectable row outside a selection group", () => {
    expect(() => render(<List.Item label="Orphan" value="orphan" />)).toThrow(
      'List.Item with a value requires List selectionMode="single".',
    )
  })
  it("names sections and renders valid native list children", async () => {
    const { container } = render(
      <List aria-label="Settings">
        <List.Section header="Account" footer="On this device">
          <List.Item label="Name" detail="Ada" />
          <List.Item label="Documentation" href="/docs" disclosure />
        </List.Section>
      </List>,
    )
    const list = screen.getByRole("list", { name: "Account" })
    expect(list).toHaveAccessibleDescription("On this device")
    expect([...list.children].every((child) => child.tagName === "LI")).toBe(true)
    expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/docs")
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("ignores non-rendering header and footer content", () => {
    render(
      <List>
        <List.Section header={false} footer={null}>
          <List.Item label="Version" detail="1.0" />
        </List.Section>
      </List>,
    )
    expect(screen.getByRole("list")).not.toHaveAttribute("aria-labelledby")
    expect(screen.getByRole("list")).not.toHaveAttribute("aria-describedby")
  })

  it("changes uncontrolled selection once and keeps separate lists independent", () => {
    const changed = vi.fn()
    render(
      <>
        <List selectionMode="single" defaultValue="light" onChange={changed} aria-label="Appearance">
          <List.Section>
            <List.Item label="Light" value="light" />
            <List.Item label="Dark" value="dark" />
          </List.Section>
        </List>
        <List selectionMode="single" defaultValue="light" aria-label="Other">
          <List.Section>
            <List.Item label="Other light" value="light" />
          </List.Section>
        </List>
      </>,
    )
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }))
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }))
    expect(changed).toHaveBeenCalledExactlyOnceWith("dark")
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked()
    expect(screen.getByRole("radio", { name: "Light" })).not.toBeChecked()
    expect(screen.getByRole("radio", { name: "Other light" })).toBeChecked()
  })

  it("keeps controlled selection authoritative and responds to prop updates", () => {
    const changed = vi.fn()
    const view = (value: string | null) => (
      <List selectionMode="single" value={value} onChange={changed} aria-label="Appearance">
        <List.Section>
          <List.Item label="Light" value="light" />
          <List.Item label="Dark" value="dark" />
        </List.Section>
      </List>
    )
    const { rerender } = render(view("light"))
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }))
    expect(changed).toHaveBeenCalledExactlyOnceWith("dark")
    expect(screen.getByRole("radio", { name: "Light" })).toBeChecked()
    rerender(view("dark"))
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked()
    rerender(view(null))
    expect(screen.getByRole("radio", { name: "Dark" })).not.toBeChecked()
  })

  it("supports an empty string selection value", () => {
    render(
      <List selectionMode="single" defaultValue="" aria-label="Options">
        <List.Section>
          <List.Item label="Empty" value="" />
        </List.Section>
      </List>,
    )
    expect(screen.getByRole("radio", { name: "Empty" })).toBeChecked()
  })

  it("suppresses disabled selection, commands, and link activation", () => {
    const change = vi.fn(),
      press = vi.fn(),
      click = vi.fn()
    render(
      <>
        <List>
          <List.Section>
            <List.Item label="Action" onClick={press} disabled />
            <List.Item label="Link" href="/docs" onClick={click} disabled />
          </List.Section>
        </List>
        <List selectionMode="single" onChange={change} aria-label="Options">
          <List.Section>
            <List.Item label="Option" value="option" disabled />
          </List.Section>
        </List>
      </>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Action" }))
    expect(fireEvent.click(screen.getByRole("link", { name: "Link" }))).toBe(false)
    fireEvent.click(screen.getByRole("radio", { name: "Option" }))
    expect(press).not.toHaveBeenCalled()
    expect(click).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    expect(screen.getByRole("button")).toBeDisabled()
    expect(screen.getByRole("radio")).toBeDisabled()
    expect(screen.getByRole("link")).toHaveAttribute("aria-disabled", "true")
  })

  it("cancels disabled auxiliary navigation and preserves enabled native activation", () => {
    const click = vi.fn()
    render(
      <List>
        <List.Section>
          <List.Item label="Disabled link" href="/docs" target="_blank" disabled onClick={click} />
          <List.Item label="Enabled link" href="/docs" target="_blank" onClick={click} />
        </List.Section>
      </List>,
    )
    for (const [label, prevented] of [
      ["Disabled link", true],
      ["Enabled link", false],
    ] as const) {
      const event = new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 })
      fireEvent(screen.getByRole("link", { name: label }), event)
      expect(event.defaultPrevented).toBe(prevented)
    }
    expect(click).not.toHaveBeenCalled()
    expect(fireEvent.click(screen.getByRole("link", { name: "Disabled link" }))).toBe(false)
    expect(click).not.toHaveBeenCalled()
  })

  it("allows the caller to cancel secondary work", () => {
    const press = vi.fn()
    render(
      <List>
        <List.Section>
          <List.Item
            label="Open"
            onClick={(event) => {
              event.preventDefault()
              if (!event.defaultPrevented) press()
            }}
          />
        </List.Section>
      </List>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Open" }))
    expect(press).not.toHaveBeenCalled()
  })

  it("activates enabled commands once and preserves native link events", () => {
    const press = vi.fn(),
      click = vi.fn((event) => event.preventDefault())
    render(
      <List>
        <List.Section>
          <List.Item label="Open" onClick={press} />
          <List.Item label="Docs" href="/docs" target="_blank" onClick={click} />
        </List.Section>
      </List>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Open" }))
    fireEvent.click(screen.getByRole("link", { name: "Docs" }), { metaKey: true })
    expect(press).toHaveBeenCalledOnce()
    expect(click.mock.calls[0]?.[0].metaKey).toBe(true)
    expect(screen.getByRole("link")).toHaveAttribute("rel", "noopener noreferrer")
  })

  it("forwards each ref to its actual semantic element", () => {
    const root = createRef<HTMLDivElement>(),
      section = createRef<HTMLDivElement>(),
      link = createRef<HTMLAnchorElement>()
    const button = createRef<HTMLButtonElement>(),
      radio = createRef<HTMLInputElement>(),
      row = createRef<HTMLLIElement>()
    render(
      <>
        <List ref={root}>
          <List.Section ref={section}>
            <List.Item ref={link} label="Docs" href="/docs" />
            <List.Item ref={button} label="Open" onClick={() => {}} />
            <List.Item ref={row} label="Version" />
          </List.Section>
        </List>
        <List selectionMode="single" aria-label="Options">
          <List.Section>
            <List.Item ref={radio} label="Option" value="a" />
          </List.Section>
        </List>
      </>,
    )
    expect(root.current?.getAttribute("role")).toBe("group")
    expect(section.current?.tagName).toBe("DIV")
    expect(link.current?.tagName).toBe("A")
    expect(button.current?.tagName).toBe("BUTTON")
    expect(radio.current?.type).toBe("radio")
    expect(row.current?.tagName).toBe("LI")
  })

  it("exposes a named accessible radio group with decorative indicators", async () => {
    const { container } = render(
      <List selectionMode="single" defaultValue="a" aria-label="Appearance">
        <List.Section>
          <List.Item label="System" value="a" />
          <List.Item label="Dark" value="b" />
        </List.Section>
      </List>,
    )
    expect(screen.getByRole("radiogroup", { name: "Appearance" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "System" })).toBeChecked()
    expect(await runAxeUnit(container)).toEqual([])
  })
})

it("keeps footer defaults and allows independent token typography overrides without DOM leakage", () => {
  const { container, rerender } = render(
    <List>
      <List.Section header="Account" footer="Stored on this device">
        <List.Item label="Version" />
      </List.Section>
    </List>,
  )
  expect(screen.getByText("Stored on this device")).toHaveAttribute("data-variant", "footnote")
  expect(screen.getByText("Stored on this device")).toHaveAttribute("data-color", "secondary")
  rerender(
    <List>
      <List.Section
        header="Account"
        footer="Stored on this device"
        labelProps={{ color: "primary", weight: "bold" }}
        footerProps={{ variant: "body", color: "primary", weight: "medium", italic: true }}
      >
        <List.Item label="Version" />
      </List.Section>
    </List>,
  )
  const footer = screen.getByText("Stored on this device")
  expect(footer).toHaveAttribute("data-variant", "body")
  expect(footer).toHaveAttribute("data-color", "primary")
  expect(footer).toHaveAttribute("data-weight", "medium")
  expect(footer).toHaveAttribute("data-italic", "true")
  expect(screen.getByText("Account")).toHaveAttribute("data-weight", "bold")
  expect(container.querySelector("[footerprops]")).toBeNull()
  expect(screen.getByRole("list", { name: "Account" })).toHaveAccessibleDescription("Stored on this device")
})

it("preserves rich footer typography without adding a second Text wrapper", () => {
  const footerRef = createRef<HTMLSpanElement>()
  render(
    <List>
      <List.Section
        footer={
          <Text ref={footerRef} color="primary" weight="bold">
            Rich footer
          </Text>
        }
        footerProps={{ color: "secondary", weight: "light" }}
      >
        <List.Item label="Version" />
      </List.Section>
    </List>,
  )
  const footer = screen.getByText("Rich footer")
  expect(footerRef.current).toBe(footer)
  expect(footer).toHaveAttribute("data-color", "primary")
  expect(footer).toHaveAttribute("data-weight", "bold")
  expect(footer.parentElement).toHaveClass("lq-list-footer")
  expect(footer.parentElement?.querySelectorAll(".lq-text")).toHaveLength(1)
})

it("keeps Section refs/classes on the wrapper and supplied ARIA on the owned list", () => {
  const section = createRef<HTMLDivElement>()
  render(
    <List>
      <List.Section ref={section} className="caller-section" aria-label="Owned inner list" header="Header">
        <List.Item label="Static value" />
      </List.Section>
    </List>,
  )
  const list = screen.getByRole("list", { name: "Header" })
  expect(section.current).toHaveClass("caller-section")
  expect(section.current?.tagName).toBe("DIV")
  expect(section.current).toContainElement(list)
  expect(section.current).not.toHaveAttribute("aria-label")
  expect(list.tagName).toBe("UL")
  expect(list).toHaveAttribute("aria-label", "Owned inner list")
  expect(list).toHaveAccessibleName("Header")
  expect(list).not.toHaveClass("caller-section")
})
