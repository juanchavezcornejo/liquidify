/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { type ReactElement, type ReactNode, StrictMode, useEffect, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ActionSheet } from "../components/action-sheet/action-sheet"
import { Alert } from "../components/alert/alert"
import { ContextMenu } from "../components/context-menu/context-menu"
import { Dialog } from "../components/dialog/dialog"
import { DisclosureGroup } from "../components/disclosure-group/disclosure-group"
import { Popover } from "../components/popover/popover"
import { Sheet } from "../components/sheet/sheet"
import { Overlay } from "./overlay"
import { Popup } from "./popup"

const originalMatchMedia = window.matchMedia
afterEach(() => {
  cleanup()
  window.matchMedia = originalMatchMedia
})
const animate = (): void => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false })
}
const OwnedPopup = ({ defaultOpen = false }: { defaultOpen?: boolean }): ReactElement => (
  <Popover aria-label="Popover" trigger={<button type="button">Choose</button>} defaultOpen={defaultOpen}>
    <button type="button">Option</button>
  </Popover>
)
const hosts: { name: string; render: (children: ReactNode, onOpenChange: (open: boolean) => void) => ReactElement }[] =
  [
    {
      name: "Dialog",
      render: (children, onOpenChange) => (
        <Dialog title="Host" actions={[{ id: "done", label: "Done" }]} defaultOpen onOpenChange={onOpenChange}>
          {children}
        </Dialog>
      ),
    },
    {
      name: "Alert",
      render: (children, onOpenChange) => (
        <Alert title="Host" actions={[{ id: "done", label: "Done" }]} defaultOpen onOpenChange={onOpenChange}>
          {children}
        </Alert>
      ),
    },
    {
      name: "Sheet",
      render: (children, onOpenChange) => (
        <Sheet
          aria-label={"Sheet"}
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          defaultOpen
          onOpenChange={onOpenChange}
        >
          {children}
        </Sheet>
      ),
    },
  ]

describe("modal-owned popup layers", () => {
  for (const host of hosts) {
    it(`${host.name}: protects a child opened after the modal and dismisses one layer per Escape`, () => {
      const onOpenChange = vi.fn()
      render(host.render(<OwnedPopup />, onOpenChange))
      fireEvent.click(screen.getByRole("button", { name: "Choose" }))
      const option = screen.getByRole("button", { name: "Option" })
      expect(option.closest("[inert], [aria-hidden='true']")).toBeNull()
      fireEvent.pointerDown(option)
      expect(onOpenChange).not.toHaveBeenCalled()
      fireEvent.keyDown(option, { key: "Escape" })
      expect(screen.queryByRole("button", { name: "Option" })).not.toBeInTheDocument()
      expect(onOpenChange).not.toHaveBeenCalled()
      fireEvent.keyDown(document, { key: "Escape" })
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    })
    it(`${host.name}: exempts an initially-open child portal from isolation`, () => {
      render(host.render(<OwnedPopup defaultOpen />, vi.fn()))
      expect(screen.getByRole("button", { name: "Option" }).closest("[inert], [aria-hidden='true']")).toBeNull()
      expect(document.querySelector(".lq-popup-content")).not.toHaveAttribute("inert")
    })
  }
  it("includes owned popup controls in the modal Tab ring", () => {
    render(
      <Overlay defaultOpen>
        <button type="button">Before</button>
        <OwnedPopup defaultOpen />
      </Overlay>,
    )
    const option = screen.getByRole("button", { name: "Option" })
    screen.getByRole("button", { name: "Choose" }).focus()
    fireEvent.keyDown(document, { key: "Tab" })
    expect(option).toHaveFocus()
    fireEvent.keyDown(option, { key: "Tab" })
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus()
  })
  it("protects nested popup portals from ancestor outside and focus-loss dismissal", () => {
    render(
      <Overlay defaultOpen>
        <Popover aria-label="Popover" defaultOpen trigger={<button type="button">Outer popup</button>}>
          <OwnedPopup defaultOpen />
        </Popover>
      </Overlay>,
    )
    const option = screen.getByRole("button", { name: "Option" })
    fireEvent.pointerDown(option)
    expect(screen.getByRole("button", { name: "Choose" })).toBeInTheDocument()
    fireEvent.keyDown(option, { key: "Escape" })
    expect(screen.getByRole("button", { name: "Choose" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Option" })).not.toBeInTheDocument()
  })
  it("keeps a modal in a closed ContextMenu source subtree independently available", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={[{ id: "source-command", label: "Source command" }]}>
        <button type="button">Source control</button>
        <Dialog title="Source modal" open actions={[{ id: "done", label: "Done" }]} />
      </ContextMenu>,
    )
    expect(screen.getByRole("dialog", { name: "Source modal" })).toBeInTheDocument()
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
  it("registers portal ownership and stacking when content attaches after its open root", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const DelayedContent = (): ReactElement | null => {
      const [mounted, setMounted] = useState(false)
      useEffect(() => setMounted(true), [])
      return mounted ? (
        <Popup.Content>
          <button type="button">Delayed option</button>
        </Popup.Content>
      ) : null
    }
    render(
      <Overlay defaultOpen>
        <Popup defaultOpen>
          <Popup.Trigger>Delayed popup</Popup.Trigger>
          <DelayedContent />
        </Popup>
      </Overlay>,
    )
    const option = screen.getByRole("button", { name: "Delayed option" })
    expect(option.closest("[inert], [aria-hidden='true']")).toBeNull()
    expect(option.closest<HTMLElement>(".lq-popup-content")?.style.zIndex).toBe("calc(var(--lq-z-modal) + 1)")
  })
  it("raises an owned portal above its modal and a newer modal above that whole subtree", () => {
    animate()
    const view = render(
      <>
        <Overlay open>
          <OwnedPopup defaultOpen />
        </Overlay>
        <Overlay open={false}>
          <button type="button">New modal</button>
        </Overlay>
      </>,
    )
    const popup = document.querySelector<HTMLElement>(".lq-popup-content")
    expect(popup?.style.zIndex).toBe("calc(var(--lq-z-modal) + 1)")
    view.rerender(
      <>
        <Overlay open>
          <OwnedPopup defaultOpen />
        </Overlay>
        <Overlay open>
          <button type="button">New modal</button>
        </Overlay>
      </>,
    )
    const overlays = document.querySelectorAll<HTMLElement>(".lq-overlay")
    expect(overlays[1]?.style.zIndex).toBe("calc(var(--lq-z-modal) + 2)")
  })
  it("deactivates a child portal while its owning modal retains its exit animation", () => {
    animate()
    const view = render(
      <Overlay open>
        <OwnedPopup defaultOpen />
      </Overlay>,
    )
    const panel = document.querySelector(".lq-popup-content")
    view.rerender(
      <Overlay open={false}>
        <OwnedPopup defaultOpen />
      </Overlay>,
    )
    expect(panel).toBeInTheDocument()
    expect(panel).toHaveAttribute("inert")
    expect(panel).toHaveAttribute("aria-hidden", "true")
    expect(panel).toHaveAttribute("data-state", "closed")
    view.rerender(
      <Overlay open>
        <OwnedPopup defaultOpen />
      </Overlay>,
    )
    expect(document.querySelector(".lq-popup-content")).toBe(panel)
    expect(panel).not.toHaveAttribute("inert")
    expect(panel).not.toHaveAttribute("aria-hidden")
  })
  it("retains a non-dismissible modal after its child closes", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay defaultOpen dismissible={false} onOpenChange={onOpenChange}>
        <OwnedPopup defaultOpen />
      </Overlay>,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.getByRole("button", { name: "Choose" })).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })
  it("unmounts child portals and restores original background attributes in StrictMode", () => {
    const background = document.createElement("aside")
    background.setAttribute("aria-hidden", "false")
    document.body.append(background)
    const view = render(
      <StrictMode>
        <Overlay open>
          <OwnedPopup defaultOpen />
        </Overlay>
      </StrictMode>,
    )
    expect(background).toHaveAttribute("inert")
    expect(screen.getByRole("button", { name: "Option" })).toBeInTheDocument()
    view.rerender(
      <StrictMode>
        <Overlay open={false}>
          <OwnedPopup defaultOpen />
        </Overlay>
      </StrictMode>,
    )
    expect(document.querySelector(".lq-popup-content")).not.toBeInTheDocument()
    expect(background).not.toHaveAttribute("inert")
    expect(background).toHaveAttribute("aria-hidden", "false")
    background.remove()
  })
  it("gives a nested modal precedence over its ancestor popup", () => {
    const parentClose = vi.fn(),
      childClose = vi.fn(),
      popupClose = vi.fn()
    render(
      <Overlay open onOpenChange={parentClose}>
        <Popup open onOpenChange={popupClose}>
          <Popup.Trigger>Commands</Popup.Trigger>
          <Popup.Content>
            <Overlay open onOpenChange={childClose}>
              <button type="button">Nested modal</button>
            </Overlay>
          </Popup.Content>
        </Popup>
      </Overlay>,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(childClose).toHaveBeenCalledExactlyOnceWith(false)
    expect(parentClose).not.toHaveBeenCalled()
    expect(popupClose).not.toHaveBeenCalled()
  })
})

describe("retained closing content", () => {
  it("retains ActionSheet exit visuals while blocking stale commands", () => {
    animate()
    const actionClick = vi.fn()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={<button type="button">Actions</button>}
        defaultOpen
        actions={[{ id: "delete", label: "Delete", onClick: actionClick }]}
      />,
    )
    const row = screen.getByRole("menuitem", { name: "Delete" }),
      panel = row.closest(".lq-popup-content")
    fireEvent.click(row)
    expect(panel).toBeInTheDocument()
    expect(panel).toHaveAttribute("data-state", "closed")
    expect(panel).toHaveAttribute("inert")
    expect(panel).toHaveAttribute("aria-hidden", "true")
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    fireEvent.click(row)
    fireEvent.keyDown(row, { key: "Enter" })
    expect(actionClick).toHaveBeenCalledTimes(1)
    fireEvent.animationEnd(panel as Element)
    expect(panel).not.toBeInTheDocument()
  })
  it("keeps a controlled rejection interactive and reopens the same retained node", () => {
    animate()
    const actionClick = vi.fn()
    const content = (open: boolean): ReactElement => (
      <ActionSheet
        aria-label="Actions"
        trigger={<button type="button">Actions</button>}
        open={open}
        actions={[{ id: "delete", label: "Delete", onClick: actionClick }]}
      />
    )
    const view = render(content(true)),
      row = screen.getByRole("menuitem", { name: "Delete" }),
      panel = row.closest(".lq-popup-content")
    fireEvent.click(row)
    fireEvent.click(row)
    expect(actionClick).toHaveBeenCalledTimes(2)
    expect(panel).not.toHaveAttribute("inert")
    view.rerender(content(false))
    expect(panel).toHaveAttribute("inert")
    view.rerender(content(true))
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBe(row)
    expect(panel).not.toHaveAttribute("inert")
    expect(panel).not.toHaveAttribute("aria-hidden")
  })
  it("blocks retained interactive Popover content without replacing its panel", () => {
    animate()
    const onClick = vi.fn()
    const content = (open: boolean): ReactElement => (
      <Popover aria-label="Popover" trigger={<button type="button">Details</button>} open={open}>
        <button type="button" onClick={onClick}>
          Perform
        </button>
      </Popover>
    )
    const view = render(content(true)),
      child = screen.getByRole("button", { name: "Perform" }),
      panel = child.closest(".lq-popup-content")
    view.rerender(content(false))
    expect(panel).toBeInTheDocument()
    fireEvent.click(child)
    expect(onClick).not.toHaveBeenCalled()
  })
  it("deactivates an exiting disclosure's owned popup portal and restores it on interrupted reopen", () => {
    animate()
    const content = (expanded: boolean): ReactElement => (
      <DisclosureGroup label="Advanced" expanded={expanded}>
        <OwnedPopup defaultOpen />
      </DisclosureGroup>
    )
    const view = render(content(true))
    const panel = document.querySelector(".lq-popup-content")
    expect(screen.getByRole("button", { name: "Option" })).toBeInTheDocument()
    view.rerender(content(false))
    expect(panel).toBeInTheDocument()
    expect(panel).toHaveAttribute("inert")
    expect(panel).toHaveAttribute("aria-hidden", "true")
    expect(screen.queryByRole("button", { name: "Option" })).not.toBeInTheDocument()
    view.rerender(content(true))
    expect(document.querySelector(".lq-popup-content")).toBe(panel)
    expect(screen.getByRole("button", { name: "Option" })).toBeInTheDocument()
  })
  it("returns disclosure focus to its header and deactivates the same exiting content node", () => {
    animate()
    const onClick = vi.fn()
    const content = (expanded: boolean): ReactElement => (
      <DisclosureGroup label="Advanced" expanded={expanded}>
        <button type="button" onClick={onClick} onKeyDown={onClick}>
          Child action
        </button>
      </DisclosureGroup>
    )
    const view = render(content(true)),
      child = screen.getByRole("button", { name: "Child action" }),
      region = child.closest(".lq-disclosure-group-content")
    child.focus()
    view.rerender(content(false))
    expect(region).toBeInTheDocument()
    expect(region).toHaveAttribute("data-state", "exiting")
    expect(region).toHaveAttribute("inert")
    expect(region).toHaveAttribute("aria-hidden", "true")
    expect(screen.getByRole("button", { name: "Advanced" })).toHaveFocus()
    fireEvent.click(child)
    fireEvent.keyDown(child, { key: "Enter" })
    expect(onClick).not.toHaveBeenCalled()
    view.rerender(content(true))
    expect(screen.getByRole("button", { name: "Child action" })).toBe(child)
    expect(region).not.toHaveAttribute("inert")
    fireEvent.click(child)
    expect(onClick).toHaveBeenCalledOnce()
  })
})
