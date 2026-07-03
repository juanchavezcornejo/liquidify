/**
 * Unit suite for the useLongPress hook (LQ-721).
 *
 * ContextMenu's three open gestures — a ~500ms pointer hold (cancelled by
 * movement past a deadzone or an early release), the native `contextmenu`
 * event, and a keyboard activation (Enter / Space / ContextMenu key) — all
 * collapse into `onOpen`. This suite drives the hook through a tiny harness
 * exposing its handlers on a `<div>`.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the deadzone check in `onPointerMove` (never
 * cancel on movement) — the "movement past the deadzone cancels the hold"
 * test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import type { ReactElement } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LONG_PRESS_DEADZONE_PX, LONG_PRESS_DURATION_MS, useLongPress } from "./long-press"

afterEach(() => {
  cleanup()
})

// jsdom's PointerEvent constructor drops `clientX`/`clientY` from the init
// dict (the same gap slider.test.tsx works around), so
// `fireEvent.pointer*(el, { clientX })` leaves the synthetic event's
// coordinate undefined. Construct the event and pin the coordinates as own
// properties before dispatch so the deadzone math reads real values.
type Pointer = "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel"
const firePointer = (el: Element, kind: Pointer, init: { clientX?: number; clientY?: number } = {}): void => {
  const ev = createEvent[kind](el, { pointerId: 1 })
  if (init.clientX !== undefined) Object.defineProperty(ev, "clientX", { value: init.clientX })
  if (init.clientY !== undefined) Object.defineProperty(ev, "clientY", { value: init.clientY })
  fireEvent(el, ev)
}

const Harness = ({ onOpen }: { onOpen: () => void }): ReactElement => {
  const { armed, handlers } = useLongPress(onOpen)
  return (
    <div data-testid="source" data-armed={armed} {...handlers}>
      source
    </div>
  )
}

describe("useLongPress — pointer hold", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("arms on pointerdown and opens after the threshold elapses", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0 })
    expect(source).toHaveAttribute("data-armed", "true")
    expect(onOpen).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).toHaveBeenCalledOnce()
    expect(source).toHaveAttribute("data-armed", "false")
  })

  it("a release before the threshold cancels without opening", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0 })
    fireEvent.pointerUp(source)
    expect(source).toHaveAttribute("data-armed", "false")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("a pointercancel before the threshold cancels without opening", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0 })
    fireEvent.pointerCancel(source)
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("movement past the deadzone cancels the hold without opening", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0 })
    firePointer(source, "pointerMove", { clientX: LONG_PRESS_DEADZONE_PX + 1, clientY: 0 })
    expect(source).toHaveAttribute("data-armed", "false")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("movement within the deadzone does not cancel the hold", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0 })
    firePointer(source, "pointerMove", { clientX: 1, clientY: 1 })
    expect(source).toHaveAttribute("data-armed", "true")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it("pointermove before any pointerdown is a no-op (no origin yet)", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerMove", { clientX: 999, clientY: 999 })
    expect(source).toHaveAttribute("data-armed", "false")
  })

  it("clears a pending hold on unmount", () => {
    const onOpen = vi.fn()
    const { unmount } = render(<Harness onOpen={onOpen} />)
    firePointer(screen.getByTestId("source"), "pointerDown", { clientX: 0, clientY: 0 })
    unmount()
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).not.toHaveBeenCalled()
  })
})

describe("useLongPress — contextmenu (right-click)", () => {
  it("opens immediately and prevents the native browser menu", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    const preventDefault = vi.spyOn(event, "preventDefault")
    screen.getByTestId("source").dispatchEvent(event)
    expect(preventDefault).toHaveBeenCalledOnce()
    expect(onOpen).toHaveBeenCalledOnce()
  })
})

describe("useLongPress — keyboard", () => {
  it.each(["Enter", " ", "ContextMenu"])("opens on %s", (key) => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    fireEvent.keyDown(screen.getByTestId("source"), { key })
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it("ignores a non-opening key", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    fireEvent.keyDown(screen.getByTestId("source"), { key: "a" })
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("ignores a repeated keydown (held key) beyond the first", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    fireEvent.keyDown(source, { key: "Enter" })
    fireEvent.keyDown(source, { key: "Enter", repeat: true })
    expect(onOpen).toHaveBeenCalledOnce()
  })
})
