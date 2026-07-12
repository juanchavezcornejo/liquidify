/**
 * StrictMode teardown harness (audit 2026-07 §14 Phase 2 item 8, §12
 * `strictmode_teardown`).
 *
 * Every listener, capture, timer, and observer a component installs must be
 * torn down on unmount — and must survive React 19's `StrictMode` double
 * mount/unmount/remount of effects without leaking a SECOND registration
 * (§8 "Effect/transient-state" contract). Until this harness existed that
 * property was discipline-only: nothing failed red if a cleanup function was
 * dropped, mismatched, or only balanced accidentally.
 *
 * `renderStrictModeTeardown` mounts `ui` inside `<StrictMode>`, drives the
 * double-invoke + unmount cycle React performs there, then unmounts for real
 * and returns a `TeardownReport`. The three assertion helpers below turn that
 * report into a single `expect(...).toEqual(...)`-friendly call:
 *
 * ```ts
 * import { renderStrictModeTeardown, assertNoLeaks } from "../../test-utils/strictmode-teardown"
 *
 * it("leaves no leaked listeners/timers/observers after unmount", () => {
 *   const report = renderStrictModeTeardown(<Toggle aria-label="Wi-Fi" defaultChecked />)
 *   assertNoLeaks(report)
 * })
 * ```
 *
 * Coverage: real DOM `addEventListener`/`removeEventListener` calls on
 * `window` and `document` are diffed by `(type, capture)` pair — every
 * component in this codebase attaches global dismissal/reflow listeners
 * there (`document.addEventListener("keydown"/"pointerdown", …)`), never on
 * an arbitrary element instance. Element-level listeners are deliberately
 * NOT tracked: React's own root reconciler permanently attaches a broad set
 * of delegated listeners to the render container on every mount and never
 * removes them on unmount (by design — the container may be reused), which
 * would otherwise swamp this harness with false positives unrelated to any
 * component's own teardown discipline.
 * `setTimeout`/`setInterval` are tracked via Vitest fake timers (leaked =
 * still pending after unmount); `MutationObserver` / `ResizeObserver` /
 * `IntersectionObserver` are wrapped so every constructed instance must see a
 * matching `disconnect()`; `setPointerCapture` calls are balanced against
 * `releasePointerCapture` (or an implicit release the jsdom pointer-capture
 * polyfill does not model, so components must call it explicitly on
 * teardown/pointerup).
 *
 * @see docs/audit-2026-07-unified.md §8, §9, §12, §14 Phase 2 item 8
 */
import { cleanup, render } from "@testing-library/react"
import { act, type ReactElement, StrictMode } from "react"
import { expect, vi } from "vitest"

interface ListenerKey {
  readonly target: string
  readonly type: string
  readonly capture: boolean
}

function keyOf(target: EventTarget, type: string, options: boolean | AddEventListenerOptions | undefined): string {
  const capture = typeof options === "boolean" ? options : (options?.capture ?? false)
  const targetName =
    target === window ? "window" : target === document ? "document" : (target.constructor?.name ?? "unknown")
  return JSON.stringify({ target: targetName, type, capture } satisfies ListenerKey)
}

interface ObserverLeak {
  readonly kind: "MutationObserver" | "ResizeObserver" | "IntersectionObserver"
  readonly disconnected: boolean
}

/** What {@link renderStrictModeTeardown} found after a full mount/unmount cycle. */
export interface TeardownReport {
  /** `(target, type, capture)` triples registered more times than removed. */
  readonly leakedListenerKeys: string[]
  /** `setTimeout`/`setInterval` handles still pending after unmount. */
  readonly pendingTimerCount: number
  /** Constructed observers whose `disconnect()` was never called. */
  readonly leakedObservers: ObserverLeak[]
  /** Elements with an outstanding `setPointerCapture` never released. */
  readonly leakedPointerCaptures: number
}

/**
 * Mount `ui` inside `StrictMode`, exercise React's double-invoke dev cycle,
 * unmount, and report every leak class this harness tracks. Fake timers are
 * installed and restored internally — callers do not need `vi.useFakeTimers`
 * of their own.
 */
export function renderStrictModeTeardown(ui: ReactElement): TeardownReport {
  const listenerCounts = new Map<string, number>()
  const bump = (key: string, delta: number): void => {
    listenerCounts.set(key, (listenerCounts.get(key) ?? 0) + delta)
  }

  const originalAdd = EventTarget.prototype.addEventListener
  const originalRemove = EventTarget.prototype.removeEventListener
  const isTracked = (target: EventTarget): boolean => target === window || target === document
  const addSpy = vi.spyOn(EventTarget.prototype, "addEventListener").mockImplementation(function (
    this: EventTarget,
    type,
    listener,
    options,
  ) {
    if (isTracked(this)) bump(keyOf(this, type, options as boolean | AddEventListenerOptions | undefined), 1)
    return originalAdd.call(this, type, listener, options)
  })
  const removeSpy = vi.spyOn(EventTarget.prototype, "removeEventListener").mockImplementation(function (
    this: EventTarget,
    type,
    listener,
    options,
  ) {
    if (isTracked(this)) bump(keyOf(this, type, options as boolean | AddEventListenerOptions | undefined), -1)
    return originalRemove.call(this, type, listener, options)
  })

  const observerInstances: { kind: ObserverLeak["kind"]; disconnected: boolean }[] = []
  const wrapObserver = <T extends { new (...args: never[]): { disconnect(): void } }>(
    Ctor: T | undefined,
    kind: ObserverLeak["kind"],
  ): T | undefined => {
    if (Ctor === undefined) return undefined
    class Wrapped extends (Ctor as new (...args: never[]) => { disconnect(): void }) {
      private readonly record: { kind: ObserverLeak["kind"]; disconnected: boolean }
      constructor(...args: never[]) {
        super(...args)
        this.record = { kind, disconnected: false }
        observerInstances.push(this.record)
      }
      override disconnect(): void {
        this.record.disconnected = true
        super.disconnect()
      }
    }
    return Wrapped as unknown as T
  }

  const originalMutationObserver = globalThis.MutationObserver
  const originalResizeObserver = globalThis.ResizeObserver
  const originalIntersectionObserver = globalThis.IntersectionObserver
  // biome-ignore lint/suspicious/noExplicitAny: constructor-swap requires the any escape hatch
  globalThis.MutationObserver = wrapObserver(originalMutationObserver, "MutationObserver") as any
  // biome-ignore lint/suspicious/noExplicitAny: constructor-swap requires the any escape hatch
  globalThis.ResizeObserver = wrapObserver(originalResizeObserver, "ResizeObserver") as any
  // biome-ignore lint/suspicious/noExplicitAny: constructor-swap requires the any escape hatch
  globalThis.IntersectionObserver = wrapObserver(originalIntersectionObserver, "IntersectionObserver") as any

  const pointerCaptures = new Set<Element>()
  const originalSetCapture = Element.prototype.setPointerCapture
  const originalReleaseCapture = Element.prototype.releasePointerCapture
  Element.prototype.setPointerCapture = function (this: Element, pointerId: number) {
    pointerCaptures.add(this)
    return originalSetCapture?.call(this, pointerId)
  }
  Element.prototype.releasePointerCapture = function (this: Element, pointerId: number) {
    pointerCaptures.delete(this)
    return originalReleaseCapture?.call(this, pointerId)
  }

  vi.useFakeTimers()
  try {
    let unmount: () => void
    act(() => {
      const result = render(<StrictMode>{ui}</StrictMode>)
      unmount = result.unmount
    })
    act(() => {
      vi.runOnlyPendingTimers()
    })
    act(() => {
      unmount()
    })
    act(() => {
      vi.runOnlyPendingTimers()
    })

    const leakedListenerKeys = [...listenerCounts.entries()].filter(([, count]) => count !== 0).map(([key]) => key)
    const pendingTimerCount = vi.getTimerCount()
    const leakedObservers = observerInstances.filter((o) => !o.disconnected)
    const leakedPointerCaptures = pointerCaptures.size

    return { leakedListenerKeys, pendingTimerCount, leakedObservers, leakedPointerCaptures }
  } finally {
    vi.useRealTimers()
    addSpy.mockRestore()
    removeSpy.mockRestore()
    globalThis.MutationObserver = originalMutationObserver
    globalThis.ResizeObserver = originalResizeObserver
    globalThis.IntersectionObserver = originalIntersectionObserver
    Element.prototype.setPointerCapture = originalSetCapture
    Element.prototype.releasePointerCapture = originalReleaseCapture
    cleanup()
  }
}

/** Assert a {@link TeardownReport} shows zero leaks of any tracked class. */
export function assertNoLeaks(report: TeardownReport): void {
  expect(report.leakedListenerKeys, "leaked event listeners after unmount").toEqual([])
  expect(report.pendingTimerCount, "timers still pending after unmount").toBe(0)
  expect(report.leakedObservers, "observers never disconnected after unmount").toEqual([])
  expect(report.leakedPointerCaptures, "pointer captures never released after unmount").toBe(0)
}
