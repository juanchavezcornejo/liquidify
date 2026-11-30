/// <reference types="@testing-library/jest-dom" />
// Mutation-Probe: removing the seven-indicator window makes the count=40
// assertions fail; dropping the RTL delta reversal makes Right Arrow select 2.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PageControl } from "../components/page-control/page-control"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("PageControl audit regressions", () => {
  it("bounds a large collection and labels visible pages with their original positions", () => {
    const changed = vi.fn()
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        id="many"
        count={40}
        defaultValue={19}
        onChange={changed}
        aria-label="Many pages"
      />,
    )
    expect(screen.getAllByRole("tab")).toHaveLength(7)
    expect(screen.getByRole("tab", { name: "Page 20 of 40" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("tab", { name: "Page 17 of 40" })).toHaveAttribute("id", "many-tab-16")
    expect(screen.getByRole("tab", { name: "Page 23 of 40" })).toHaveAttribute("data-edge", "end")
    expect(changed).not.toHaveBeenCalled()
  })

  it("keeps keyboard focus when Home/End replace the focused window", () => {
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={40}
        defaultValue={19}
        aria-label="Many pages"
      />,
    )
    const middle = screen.getByRole("tab", { selected: true })
    act(() => middle.focus())
    fireEvent.keyDown(middle, { key: "End" })
    const last = screen.getByRole("tab", { name: "Page 40 of 40" })
    expect(last).toHaveFocus()
    fireEvent.keyDown(last, { key: "ArrowRight" })
    const first = screen.getByRole("tab", { name: "Page 1 of 40" })
    expect(first).toHaveFocus()
    fireEvent.keyDown(first, { key: "End" })
    fireEvent.keyDown(screen.getByRole("tab", { selected: true }), { key: "Home" })
    expect(screen.getByRole("tab", { name: "Page 1 of 40" })).toHaveFocus()
  })

  it("does not move a rejected controlled window, and follows an accepted external update", () => {
    const changed = vi.fn()
    const { rerender } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={40}
        value={19}
        onChange={changed}
        aria-label="Pages"
      />,
    )
    const active = screen.getByRole("tab", { selected: true })
    act(() => active.focus())
    fireEvent.keyDown(active, { key: "End" })
    expect(changed).toHaveBeenCalledExactlyOnceWith(39)
    expect(screen.queryByRole("tab", { name: "Page 40 of 40" })).toBeNull()
    expect(active).toHaveFocus()
    rerender(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={40}
        value={39}
        onChange={changed}
        aria-label="Pages"
      />,
    )
    expect(screen.getByRole("tab", { name: "Page 40 of 40" })).toHaveFocus()
    rerender(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={2}
        value={1}
        onChange={changed}
        aria-label="Pages"
      />,
    )
    expect(screen.getAllByRole("tab")).toHaveLength(2)
    expect(screen.getByRole("tab", { name: "Page 2 of 2" })).toHaveFocus()
  })

  it("does not steal outside focus when its window changes", () => {
    const { rerender } = render(
      <>
        <button type="button">Outside</button>
        <PageControl
          aria-label={"PageControl"}
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={40}
          value={0}
          onChange={() => {}}
        />
      </>,
    )
    act(() => screen.getByRole("button", { name: "Outside" }).focus())
    rerender(
      <>
        <button type="button">Outside</button>
        <PageControl
          aria-label={"PageControl"}
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={40}
          value={39}
          onChange={() => {}}
        />
      </>,
    )
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus()
  })

  it("reverses horizontal keys in RTL and honors a nested LTR override", () => {
    const { rerender } = render(
      <div dir="rtl">
        <PageControl
          aria-label={"PageControl"}
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={4}
          defaultValue={1}
        />
      </div>,
    )
    fireEvent.keyDown(screen.getByRole("tab", { selected: true }), { key: "ArrowRight" })
    expect(screen.getByRole("tab", { name: "Page 1 of 4" })).toHaveAttribute("aria-selected", "true")
    fireEvent.keyDown(screen.getByRole("tab", { selected: true }), { key: "ArrowLeft" })
    expect(screen.getByRole("tab", { name: "Page 2 of 4" })).toHaveAttribute("aria-selected", "true")
    rerender(
      <div dir="rtl">
        <div dir="ltr">
          <PageControl
            aria-label={"PageControl"}
            getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
            count={4}
            defaultValue={1}
          />
        </div>
      </div>,
    )
    fireEvent.keyDown(screen.getByRole("tab", { selected: true }), { key: "ArrowRight" })
    expect(screen.getByRole("tab", { name: "Page 3 of 4" })).toHaveAttribute("aria-selected", "true")
  })

  it("formats original zero-based positions and total count in a window", () => {
    render(
      <PageControl
        aria-label={"PageControl"}
        count={40}
        defaultValue={19}
        getPageLabel={(index, count) => `Página ${index + 1} de ${count}`}
      />,
    )
    expect(screen.getByRole("tab", { name: "Página 20 de 40" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getAllByRole("tab")).toHaveLength(7)
  })

  it("disconnects its width observer on unmount", () => {
    const disconnect = vi.fn()
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn()
        disconnect = disconnect
      },
    )
    const { unmount } = render(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={40}
      />,
    )
    unmount()
    expect(disconnect).toHaveBeenCalled()
  })

  it("server-renders only the bounded initial window with deterministic IDs", () => {
    const markup = renderToString(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        id="server-pages"
        count={100000}
        defaultValue={99999}
      />,
    )
    expect(markup.match(/role="tab"/g)).toHaveLength(7)
    expect(markup).toContain('id="server-pages-tab-99999" aria-selected="true"')
  })
})
