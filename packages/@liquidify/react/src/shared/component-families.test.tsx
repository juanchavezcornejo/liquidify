import { render, screen } from "@testing-library/react"
import { createRef, Fragment } from "react"
import { describe, expect, it, vi } from "vitest"
import { Form as SubpathForm, Section as SubpathSection } from "../entries/form"
import { Sidebar as SubpathSidebar } from "../entries/sidebar"
import * as api from "../index"
import "../test-utils/adaptive-browser"

const Opaque = vi.fn(() => <api.SegmentedControl.Item value="opaque">Opaque</api.SegmentedControl.Item>)

describe("public component families", () => {
  it("exposes owned parts only through their parent", () => {
    for (const name of [
      "SidebarHeader",
      "SidebarFooter",
      "SidebarSection",
      "SidebarGroup",
      "SidebarItem",
      "MinimizableBarRegion",
      "ExpandableBarRegion",
    ])
      expect(name in api, name).toBe(false)
    expect(api.AppBar.MinimizableRegion).toBeTypeOf("function")
    expect(api.AppBar.ExpandableRegion).toBeTypeOf("function")
  })

  it("shares actual member identities across root and subpath imports", () => {
    expect(api.Sidebar.Item).toBe(SubpathSidebar.Item)
    expect(api.Form.Section).toBe(api.Section)
    expect(SubpathForm.Section).toBe(SubpathSection)
    expect(api.Section).toBe(SubpathSection)
  })

  it("renders AppBar slots and transports public Form, List and Tabs members", () => {
    render(
      <>
        <api.AppBar placement="top" slots={{ center: "Workspace" }} />
        <api.Form>
          <api.Form.Body>Account details</api.Form.Body>
        </api.Form>
        <api.List aria-label="Files">{new Set([<api.List.Item key="file" label="Readme" />])}</api.List>
        <api.Tabs aria-label="Views">
          <api.Tabs.Item value="details" label="Details" icon={<api.Icon name="info-circle" />}>
            Selected view
          </api.Tabs.Item>
        </api.Tabs>
      </>,
    )
    expect(screen.getByRole("banner")).toHaveTextContent("Workspace")
    expect(screen.getByText("Account details")).toBeVisible()
    expect(screen.getByText("Readme")).toBeVisible()
    expect(screen.getByRole("tabpanel", { name: "Details" })).toHaveTextContent("Selected view")
  })

  it("keeps unkeyed List siblings distinct from an explicit null string key across renders", () => {
    const errors = vi.spyOn(console, "error")
    const rows = (label: string) => (
      <api.List aria-label="Settings">
        <api.List.Section>
          <api.List.Item label="Appearance" />
          <api.List.Item label={label} />
          <api.List.Item key="null" label="Language" />
        </api.List.Section>
      </api.List>
    )
    try {
      const { rerender } = render(rows("Glass"))
      const language = screen.getByText("Language")
      rerender(rows("Material"))
      expect(screen.getByText("Language")).toBe(language)
      expect(screen.getAllByRole("listitem")).toHaveLength(3)
      expect(errors).not.toHaveBeenCalled()
    } finally {
      errors.mockRestore()
    }
  })

  it("preserves selection context and native refs through the facade", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <api.Sidebar aria-label="Library" value="all">
        <SubpathSidebar.Item aria-label="All items" value="all" ref={ref}>
          All items
        </SubpathSidebar.Item>
      </api.Sidebar>,
    )
    expect(ref.current).toBe(screen.getByRole("button", { name: "All items" }))
    expect(ref.current).toHaveAttribute("aria-current", "true")
  })

  it("preserves strict descriptor validation across fragments and opaque wrappers", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {})
    Opaque.mockClear()
    try {
      render(
        <api.SegmentedControl aria-label="Invalid descriptors">
          <Fragment key="unsupported-fragment">
            <api.SegmentedControl.Item value="fragment">Fragment</api.SegmentedControl.Item>
          </Fragment>
          <Opaque />
        </api.SegmentedControl>,
      )
      expect(screen.queryByRole("radio")).toBeNull()
      expect(Opaque).not.toHaveBeenCalled()
      expect(errors).toHaveBeenCalled()
    } finally {
      errors.mockRestore()
    }
  })
})
