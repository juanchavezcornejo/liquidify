import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { Dialog } from "../components/dialog/dialog"
import { Menu } from "../components/menu/menu"

// Mutation-Probe: drop event.defaultPrevented from Menu's command handler; cancelled commands close.
describe("Menu command event and focus regressions", () => {
  it.each(["click", "Enter", " "])("delivers one actual row click from %s and restores its trigger", async (key) => {
    // Snapshot currentTarget during dispatch; React clears it after the callback returns.
    const calls: unknown[] = []
    render(
      <Menu
        label="Commands"
        items={[
          {
            kind: "item",
            id: "run",
            label: "Run",
            onClick: (event) =>
              calls.push({ type: event.type, target: event.target, currentTarget: event.currentTarget }),
          },
        ]}
      />,
    )
    const trigger = screen.getByRole("button", { name: "Commands" })
    fireEvent.click(trigger)
    const row = screen.getByRole("menuitem", { name: "Run" })
    if (key === "click") fireEvent.click(row)
    else fireEvent.keyDown(row, { key })
    expect(calls).toEqual([{ type: "click", target: row, currentTarget: row }])
    await waitFor(() => expect(trigger).toHaveFocus())
  })
  it("preventDefault retains the menu and its focused row", () => {
    const onOpenChange = vi.fn()
    const onClick = vi.fn((event) => event.preventDefault())
    render(
      <Menu
        label="Commands"
        defaultOpen
        onOpenChange={onOpenChange}
        items={[{ kind: "item", id: "run", label: "Run", onClick }]}
      />,
    )
    const row = screen.getByRole("menuitem")
    fireEvent.keyDown(row, { key: "Enter" })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("menuitem")).toBe(row)
    expect(row).toHaveFocus()
    expect(onOpenChange).not.toHaveBeenCalled()
  })
  it("keeps a directly focused non-first cancelled command across parent updates", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Fixture() {
      const [count, setCount] = useState(0)
      return (
        <Menu
          label="Commands"
          defaultOpen
          items={[
            { kind: "item", id: "first", label: "First" },
            {
              kind: "item",
              id: "keep",
              label: `Keep ${count}`,
              onClick: (event) => {
                event.preventDefault()
                setCount((n) => n + 1)
              },
            },
          ]}
        />
      )
    }
    render(<Fixture />)
    const row = screen.getByRole("menuitem", { name: "Keep 0" })
    act(() => row.focus())
    fireEvent.keyDown(row, { key: "Enter" })
    expect(screen.getByRole("menuitem", { name: "Keep 1" })).toHaveFocus()
  })
  it("a thrown callback does not request dismissal", () => {
    const onOpenChange = vi.fn()
    const error = (event: ErrorEvent) => event.preventDefault()
    window.addEventListener("error", error)
    try {
      render(
        <Menu
          label="Commands"
          defaultOpen
          onOpenChange={onOpenChange}
          items={[
            {
              kind: "item",
              id: "run",
              label: "Run",
              onClick: () => {
                throw new Error("caller error")
              },
            },
          ]}
        />,
      )
      fireEvent.click(screen.getByRole("menuitem"))
      expect(screen.getByRole("menu")).toBeInTheDocument()
      expect(onOpenChange).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener("error", error)
    }
  })
  it("does not await a command promise", async () => {
    const onClick = vi.fn(() => new Promise<void>(() => {}))
    render(<Menu label="Commands" defaultOpen items={[{ kind: "item", id: "run", label: "Run", onClick }]} />)
    fireEvent.click(screen.getByRole("menuitem"))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("menu")).toBeNull()
    await waitFor(() => expect(screen.getByRole("button")).toHaveFocus())
  })
  it("suppresses disabled commands", () => {
    const onClick = vi.fn()
    render(
      <Menu
        label="Commands"
        defaultOpen
        items={[{ kind: "item", id: "run", label: "Run", disabled: true, onClick }]}
      />,
    )
    fireEvent.click(screen.getByRole("menuitem"))
    fireEvent.keyDown(screen.getByRole("menuitem"), { key: "Enter" })
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })
  it("a refusing controlled owner keeps the menu focused", async () => {
    const onOpenChange = vi.fn()
    render(
      <Menu label="Commands" open onOpenChange={onOpenChange} items={[{ kind: "item", id: "run", label: "Run" }]} />,
    )
    const row = screen.getByRole("menuitem")
    fireEvent.click(row)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(screen.getByRole("menuitem")).toBe(row)
    expect(row).toHaveFocus()
  })
  it("restores command focus after a controlled owner previously refused Tab dismissal", async () => {
    let acceptClose = false
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Fixture() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <Menu
            label="Commands"
            open={open}
            onOpenChange={(next) => {
              if (next || acceptClose) setOpen(next)
            }}
            items={[{ kind: "item", id: "run", label: "Run" }]}
          />
          <button type="button">After</button>
        </>
      )
    }
    render(<Fixture />)
    const trigger = screen.getByRole("button", { name: "Commands" })
    const row = screen.getByRole("menuitem", { name: "Run" })
    fireEvent.keyDown(row, { key: "Tab" })
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus()
    expect(screen.getByRole("menu")).toBeInTheDocument()
    acceptClose = true
    act(() => row.focus())
    fireEvent.click(row)
    await waitFor(() => expect(trigger).toHaveFocus())
  })
  it("preserves focus deliberately moved by a callback", async () => {
    render(
      <>
        <button type="button" id="editor">
          Editor
        </button>
        <Menu
          label="Commands"
          defaultOpen
          items={[{ kind: "item", id: "run", label: "Run", onClick: () => document.getElementById("editor")?.focus() }]}
        />
      </>,
    )
    fireEvent.click(screen.getByRole("menuitem"))
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(screen.getByRole("button", { name: "Editor" })).toHaveFocus()
  })
  it("does not restore behind a newly opened Dialog", async () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Fixture() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <Menu
            label="Commands"
            defaultOpen
            items={[{ kind: "item", id: "run", label: "Run", onClick: () => setOpen(true) }]}
          />
          <Dialog title="Editor" open={open} onOpenChange={setOpen} actions={[{ id: "done", label: "Done" }]}>
            <input aria-label="Draft" />
          </Dialog>
        </>
      )
    }
    render(<Fixture />)
    fireEvent.click(screen.getByRole("menuitem"))
    await waitFor(() => expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement))
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement)
  })
  it("never focuses a removed trigger", async () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Fixture() {
      const [shown, setShown] = useState(true)
      return (
        <>
          <button type="button">Remaining</button>
          {shown && (
            <Menu
              label="Commands"
              defaultOpen
              items={[{ kind: "item", id: "run", label: "Run", onClick: () => setShown(false) }]}
            />
          )}
        </>
      )
    }
    render(<Fixture />)
    fireEvent.click(screen.getByRole("menuitem"))
    await waitFor(() => expect(screen.queryByRole("button", { name: "Commands" })).toBeNull())
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(document.activeElement?.isConnected).toBe(true)
  })
  it("cancels a pending return when the menu reopens before the next frame", async () => {
    render(<Menu label="Commands" defaultOpen items={[{ kind: "item", id: "run", label: "Run" }]} />)
    const trigger = screen.getByRole("button")
    fireEvent.click(screen.getByRole("menuitem"))
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    const row = screen.getByRole("menuitem")
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(row).toHaveFocus()
  })
  it("a trigger disabled during a pending return cannot receive focus", async () => {
    const tree = (disabled: boolean) => (
      <Menu label="Commands" disabled={disabled} items={[{ kind: "item", id: "run", label: "Run" }]} />
    )
    const x = render(tree(false))
    fireEvent.click(screen.getByRole("button"))
    fireEvent.click(screen.getByRole("menuitem"))
    x.rerender(tree(true))
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(screen.getByRole("button")).toBeDisabled()
    expect(screen.getByRole("button")).not.toHaveFocus()
  })
  it("unmount cancels pending restoration without stealing surviving focus", async () => {
    const outside = document.createElement("button")
    outside.textContent = "Surviving control"
    document.body.append(outside)
    try {
      const x = render(<Menu label="Commands" defaultOpen items={[{ kind: "item", id: "run", label: "Run" }]} />)
      fireEvent.click(screen.getByRole("menuitem"))
      x.unmount()
      outside.focus()
      await new Promise((resolve) => setTimeout(resolve, 40))
      expect(outside).toHaveFocus()
    } finally {
      outside.remove()
    }
  })
})
