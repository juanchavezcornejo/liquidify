/** ContextMenu audit regressions. Mutation-Probe: remove consumed-click capture or active-id dependency. */
import { IncreaseContrast, Material } from "@liquidify/glass"
import { act, cleanup, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ContextMenu } from "../components/context-menu/context-menu"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const items = [
  { id: "copy", label: "Copy" },
  { id: "share", label: "Share" },
]
const source = (): HTMLElement => document.querySelector(".lq-context-menu-source") as HTMLElement
const pointer = (
  target: Element,
  kind: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel",
  x = 0,
  y = 0,
  id = 1,
): void => {
  const event = createEvent[kind](target)
  for (const [key, value] of Object.entries({ pointerId: id, button: 0, clientX: x, clientY: y }))
    Object.defineProperty(event, key, { value })
  fireEvent(target, event)
}

describe("ContextMenu audit regressions", () => {
  it("consumes only the pointer click following a completed hold before nested submission", () => {
    vi.useFakeTimers()
    const click = vi.fn(),
      submit = vi.fn((e) => e.preventDefault())
    render(
      <form onSubmit={submit}>
        <ContextMenu aria-label={"Context menu"} items={items}>
          <button type="submit" onClick={click}>
            Save
          </button>
        </ContextMenu>
      </form>,
    )
    const button = screen.getByRole("button", { name: "Save" })
    pointer(button, "pointerDown")
    act(() => vi.advanceTimersByTime(500))
    pointer(button, "pointerUp")
    fireEvent.click(button, { detail: 1 })
    expect(click).not.toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()
    pointer(button, "pointerDown")
    pointer(button, "pointerUp")
    fireEvent.click(button, { detail: 1 })
    expect(click).toHaveBeenCalledTimes(1)
    expect(submit).toHaveBeenCalledTimes(1)
    fireEvent.click(button, { detail: 0 })
    expect(click).toHaveBeenCalledTimes(2)
  })

  it.each(["pointerMove", "pointerUp", "pointerCancel"] as const)(
    "cancels an armed hold on document %s outside the source",
    (kind) => {
      vi.useFakeTimers()
      const change = vi.fn()
      render(
        <ContextMenu aria-label={"Context menu"} items={items} onOpenChange={change}>
          Source
        </ContextMenu>,
      )
      pointer(source(), "pointerDown")
      pointer(document.body, kind, 100, 100)
      act(() => vi.advanceTimersByTime(600))
      expect(change).not.toHaveBeenCalled()
      expect(screen.queryByRole("menu")).toBeNull()
    },
  )

  it("reconciles focus when the active item changes at the same index", () => {
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={items} open>
        Source
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
    rerender(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "new", label: "New" },
          { id: "share", label: "Share" },
        ]}
        open
      >
        Source
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "New" })).toHaveFocus()
  })

  it("does not reclaim focus after a controlled caller rejects focus-out dismissal", () => {
    const view = (rows: typeof items) => (
      <>
        <ContextMenu aria-label={"Context menu"} items={rows} open>
          Source
        </ContextMenu>
        <input aria-label="Outside draft" />
      </>
    )
    const { rerender } = render(view(items))
    screen.getByRole("textbox").focus()
    rerender(view([{ id: "new", label: "New" }]))
    expect(screen.getByRole("textbox")).toHaveFocus()
  })

  it("closes once on Tab without taking focus back from the destination", async () => {
    const change = vi.fn()
    render(
      <>
        <ContextMenu aria-label={"Context menu"} items={items} defaultOpen onOpenChange={change}>
          Source
        </ContextMenu>
        <button type="button">Destination</button>
      </>,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Copy" }), { key: "Tab" })
    screen.getByRole("button", { name: "Destination" }).focus()
    await waitFor(() => expect(change).toHaveBeenCalledExactlyOnceWith(false))
    expect(screen.getByRole("button", { name: "Destination" })).toHaveFocus()
  })

  it("uses a named group and valid relationships without changing child semantics", () => {
    render(
      <ContextMenu items={items} aria-label="Message actions">
        <input aria-label="Message" />
      </ContextMenu>,
    )
    expect(source()).toHaveAttribute("role", "group")
    expect(source()).toHaveAccessibleName("Message actions")
    expect(source()).not.toHaveAttribute("aria-expanded")
    expect(source()).not.toHaveAttribute("aria-haspopup")
    fireEvent.keyDown(source(), { key: "Enter" })
    expect(source()).toHaveAttribute("aria-controls", screen.getByRole("menu").id)
    expect(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument()
  })

  it("mirrors local direction into the portal and updates it while open", async () => {
    const { rerender } = render(
      <div dir="rtl">
        <ContextMenu aria-label={"Context menu"} items={items} open>
          Source
        </ContextMenu>
      </div>,
    )
    await waitFor(() => expect(screen.getByRole("menu")).toHaveAttribute("dir", "rtl"))
    rerender(
      <div dir="ltr">
        <ContextMenu aria-label={"Context menu"} items={items} open>
          Source
        </ContextMenu>
      </div>,
    )
    await waitFor(() => expect(screen.getByRole("menu")).toHaveAttribute("dir", "ltr"))
  })

  it("retains cancellation ownership after a completed hold emits contextmenu", () => {
    vi.useFakeTimers()
    const change = vi.fn(),
      click = vi.fn()
    render(
      <ContextMenu aria-label={"Context menu"} items={items} onOpenChange={change}>
        <button type="button" onClick={click}>
          Native action
        </button>
      </ContextMenu>,
    )
    const button = screen.getByRole("button", { name: "Native action" })
    pointer(button, "pointerDown")
    act(() => vi.advanceTimersByTime(500))
    fireEvent.contextMenu(button)
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
    pointer(document.body, "pointerCancel")
    fireEvent.click(button, { detail: 1 })
    expect(click).toHaveBeenCalledOnce()
  })

  it("disconnects source-direction observers on close and StrictMode cleanup", () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe")
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect")
    try {
      const view = (open: boolean) => (
        <StrictMode>
          <ContextMenu aria-label={"Context menu"} items={items} open={open}>
            Source
          </ContextMenu>
        </StrictMode>
      )
      const { rerender, unmount } = render(view(true))
      const host = source()
      const owned = new Set(
        observe.mock.calls.flatMap((args, index) => (args[0] === host ? [observe.mock.contexts[index]] : [])),
      )
      expect(owned.size).toBeGreaterThan(0)
      rerender(view(false))
      for (const observer of owned) expect(disconnect.mock.contexts).toContain(observer)
      rerender(view(true))
      const reopened = observe.mock.contexts.at(-1)
      unmount()
      expect(disconnect.mock.contexts).toContain(reopened)
    } finally {
      observe.mockRestore()
      disconnect.mockRestore()
    }
  })

  it("defaults to frosted even inside a different material provider", () => {
    render(
      <Material default="clear">
        <ContextMenu aria-label={"Context menu"} items={items} open>
          Source
        </ContextMenu>
      </Material>,
    )
    expect(screen.getByRole("menu")).toHaveAttribute("data-glass-material", "frosted")
  })

  it("cleans an active hold and supports React 19 ref cleanup under StrictMode", () => {
    vi.useFakeTimers()
    const change = vi.fn(),
      detach = vi.fn(),
      ref = vi.fn(() => detach)
    const { unmount } = render(
      <StrictMode>
        <IncreaseContrast level="on">
          <ContextMenu aria-label={"Context menu"} ref={ref} items={items} onOpenChange={change}>
            Source
          </ContextMenu>
        </IncreaseContrast>
      </StrictMode>,
    )
    pointer(source(), "pointerDown")
    unmount()
    act(() => vi.runAllTimers())
    expect(change).not.toHaveBeenCalled()
    expect(detach).toHaveBeenCalledTimes(ref.mock.calls.length)
  })
})
