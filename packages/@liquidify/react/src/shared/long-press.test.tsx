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
import { act, cleanup, createEvent, fireEvent, render, renderHook, screen } from "@testing-library/react"
import type { ReactElement, PointerEvent as ReactPointerEvent } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LONG_PRESS_DEADZONE_PX, LONG_PRESS_DURATION_MS, useLongPress } from "./long-press"

afterEach(() => {
  cleanup()
})

// jsdom has no PointerEvent constructor, so `@testing-library/dom`'s
// createEvent falls back to the bare `Event` constructor — its init dict
// (clientX/clientY/pointerId/button included, the same gap slider.test.tsx
// works around for clientX) is silently dropped. Construct the event and pin
// every field the hook reads as an own property before dispatch so the
// deadzone math, pointer-identity tracking, and button filtering all read
// real values.
type Pointer = "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel"
const firePointer = (
  el: Element,
  kind: Pointer,
  init: { clientX?: number; clientY?: number; pointerId?: number; button?: number } = {},
): void => {
  const ev = createEvent[kind](el, { pointerId: init.pointerId ?? 1, button: init.button ?? 0 })
  if (init.clientX !== undefined) Object.defineProperty(ev, "clientX", { value: init.clientX })
  if (init.clientY !== undefined) Object.defineProperty(ev, "clientY", { value: init.clientY })
  Object.defineProperty(ev, "pointerId", { value: init.pointerId ?? 1 })
  Object.defineProperty(ev, "button", { value: init.button ?? 0 })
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
    firePointer(source, "pointerUp")
    expect(source).toHaveAttribute("data-armed", "false")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("a pointercancel before the threshold cancels without opening", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0 })
    firePointer(source, "pointerCancel")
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

  it("a pointerup from a different pointerId does not cancel another pointer's hold", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0, pointerId: 1 })
    // A stray pointerup from an unrelated pointer (e.g. a second finger lifting)
    // must not cancel pointer 1's in-progress hold.
    firePointer(source, "pointerUp", { pointerId: 2 })
    expect(source).toHaveAttribute("data-armed", "true")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it("a pointercancel from a different pointerId does not cancel another pointer's hold", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0, pointerId: 1 })
    firePointer(source, "pointerCancel", { pointerId: 2 })
    expect(source).toHaveAttribute("data-armed", "true")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it("a pointermove from a different pointerId does not cancel another pointer's hold", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0, pointerId: 1 })
    // Far past the deadzone, but from pointer 2 — must not disturb pointer 1's origin.
    firePointer(source, "pointerMove", { clientX: 999, clientY: 999, pointerId: 2 })
    expect(source).toHaveAttribute("data-armed", "true")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it("a second pointerdown from a new pointer clears the first pointer's orphaned timer", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0, pointerId: 1 })
    act(() => vi.advanceTimersByTime(200))
    // A fresh pointerdown (new pointer) arrives before pointer 1's timer fired.
    // It must cancel pointer 1's pending timer, not merely overwrite the ref
    // while the old setTimeout keeps running underneath.
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0, pointerId: 2 })
    // At this point pointer 1's original timer (armed at t=0, due at t=500)
    // would fire here if it had been orphaned instead of cleared.
    act(() => vi.advanceTimersByTime(300))
    expect(onOpen).not.toHaveBeenCalled()
    // Pointer 2's own timer (armed at t=200, due at t=700) fires here.
    act(() => vi.advanceTimersByTime(200))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it("release before the threshold, on the pointer that armed the hold, never fires onOpen", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0, pointerId: 7 })
    firePointer(source, "pointerUp", { pointerId: 7 })
    expect(source).toHaveAttribute("data-armed", "false")
    act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("a middle-click (button 1) pointerdown never arms the hold", () => {
    const onOpen = vi.fn()
    render(<Harness onOpen={onOpen} />)
    const source = screen.getByTestId("source")
    firePointer(source, "pointerDown", { clientX: 0, clientY: 0, button: 1 })
    expect(source).toHaveAttribute("data-armed", "false")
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

it.each(["onPointerUp", "onPointerCancel"] as const)(
  "%s cancels when a consumer delegates directly to the hook",
  (handler) => {
    vi.useFakeTimers()
    const onOpen = vi.fn()
    const { result, unmount } = renderHook(() => useLongPress(onOpen))
    const event = {
      pointerId: 12,
      button: 0,
      clientX: 0,
      clientY: 0,
      currentTarget: document.body,
    } as unknown as ReactPointerEvent
    try {
      act(() => result.current.handlers.onPointerDown(event))
      expect(result.current.armed).toBe(true)
      act(() => result.current.handlers[handler](event))
      expect(result.current.armed).toBe(false)
      act(() => vi.advanceTimersByTime(LONG_PRESS_DURATION_MS))
      expect(onOpen).not.toHaveBeenCalled()
    } finally {
      unmount()
      vi.useRealTimers()
    }
  },
)
