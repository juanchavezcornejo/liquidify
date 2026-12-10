// Mutation-Probe: Painting the entire row instead of its visible intersection breaks the width assertion.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { Popup } from "./popup"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it("tracks the visible part of the focused menu row without moving or resizing it", async () => {
  render(
    <Popup defaultOpen>
      <Popup.Trigger>Open</Popup.Trigger>
      <Popup.Content role="menu" aria-label="Actions">
        <button type="button" role="menuitem" className="lq-menu-row">
          Archive
        </button>
      </Popup.Content>
    </Popup>,
  )
  const panel = screen.getByRole("menu")
  const row = screen.getByRole("menuitem")
  const port = panel.querySelector<HTMLElement>(".lq-popup-content-inner")
  const ring = document.querySelector<HTMLElement>(".lq-menu-focus-ring")
  if (!port || !ring) throw new Error("The open menu must mount its scrollport and focus ring")
  vi.spyOn(port, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 30, 90, 80))
  const bounds = vi.spyOn(row, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 40, 100, 24))
  const animations = vi
    .fn()
    .mockReturnValueOnce([{ playState: "running" }])
    .mockReturnValue([])
  Object.defineProperty(panel, "getAnimations", { value: animations, configurable: true })
  act(() => row.focus())
  fireEvent.keyDown(row, { key: "ArrowDown" })
  await waitFor(() => {
    expect(ring.hidden).toBe(false)
    expect(ring.style.left).toBe("20px")
    expect(ring.style.top).toBe("40px")
    expect(ring.style.width).toBe("90px")
    expect(ring.style.height).toBe("24px")
  })
  expect(row.style.width).toBe("")
  bounds.mockReturnValue(new DOMRect(10, 120, 100, 24))
  fireEvent.keyDown(row, { key: "End" })
  await waitFor(() => expect(ring.hidden).toBe(true))
})
