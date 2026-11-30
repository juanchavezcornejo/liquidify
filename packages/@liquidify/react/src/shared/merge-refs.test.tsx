import { cleanup, render } from "@testing-library/react"
import { createRef, type Ref, StrictMode, useEffect } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Button } from "../components/button/button"
import { Picker } from "../components/picker/picker"
import { ProgressIndicator } from "../components/progress-indicator/progress-indicator"
import { SegmentedControl } from "../components/segmented-control/segmented-control"
import { Slider } from "../components/slider/slider"
import { Stepper } from "../components/stepper/stepper"
import { TextField } from "../components/text-field/text-field"
import { Toggle } from "../components/toggle/toggle"
import { assignRef, mergeRefs, useForwardedRef } from "./merge-refs"
import { Slot } from "./slot"

afterEach(cleanup)

describe("assignRef", () => {
  it("writes .current for an object ref", () => {
    const ref = createRef<HTMLDivElement>()
    const node = document.createElement("div")
    assignRef(ref, node)
    expect(ref.current).toBe(node)
  })

  it("invokes a callback ref", () => {
    let got: HTMLDivElement | null = null
    const node = document.createElement("div")
    assignRef((n) => {
      got = n
    }, node)
    expect(got).toBe(node)
  })

  it("skips a null/undefined ref without throwing", () => {
    const node = document.createElement("div")
    expect(() => assignRef(null, node)).not.toThrow()
    expect(() => assignRef(undefined, node)).not.toThrow()
  })
})

describe("mergeRefs", () => {
  it("forwards a node to BOTH an object ref and a callback ref", () => {
    const a = createRef<HTMLDivElement>()
    let b: HTMLDivElement | null = null
    const merged = mergeRefs<HTMLDivElement>(a, (n) => {
      b = n
    })
    const node = document.createElement("div")
    merged(node)
    expect(a.current).toBe(node)
    expect(b).toBe(node)
  })

  it("skips undefined refs without throwing", () => {
    const a = createRef<HTMLDivElement>()
    const merged = mergeRefs<HTMLDivElement>(a, undefined)
    const node = document.createElement("div")
    expect(() => merged(node)).not.toThrow()
    expect(a.current).toBe(node)
  })
})

describe("useMergedRefs (P0.B4 — memoized N-ref merge)", () => {
  // Slot's ref composition must be memoized: a fresh callback identity every
  // render makes React detach (ref(null)) and reattach the node each render.
  // The hook form of mergeRefs must return a stable identity while its ref
  // inputs are stable.
  it("returns an identity-stable callback across re-renders with stable inputs", async () => {
    const mod = (await import("./merge-refs")) as Record<string, unknown>
    const useMergedRefs = mod.useMergedRefs as
      | (<T>(...refs: (React.Ref<T> | undefined)[]) => React.RefCallback<T>)
      | undefined
    expect(typeof useMergedRefs).toBe("function")
    if (useMergedRefs === undefined) return

    const a = createRef<HTMLDivElement>()
    const callbackCalls: (HTMLDivElement | null)[] = []
    const b = (node: HTMLDivElement | null): void => {
      callbackCalls.push(node)
    }
    const identities: React.RefCallback<HTMLDivElement>[] = []
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Probe = ({ label }: { readonly label: string }): React.ReactElement => {
      const merged = useMergedRefs<HTMLDivElement>(a, b)
      identities.push(merged)
      return <div data-label={label} ref={merged} />
    }
    const { rerender, container } = render(<Probe label="x" />)
    rerender(<Probe label="x" />)
    rerender(<Probe label="x" />)

    expect(identities.length).toBeGreaterThanOrEqual(3)
    expect(identities[1]).toBe(identities[0])
    expect(identities[2]).toBe(identities[0])
    // Both refs observe the node; no detach/reattach churn across re-renders.
    const node = container.querySelector("div")
    expect(a.current).toBe(node)
    expect(callbackCalls).toEqual([node])
  })
})

describe("useForwardedRef", () => {
  it("the local ref and the forwarded ref both observe the mounted node; both get null on unmount", () => {
    const forwarded = createRef<HTMLDivElement>()
    let local: HTMLDivElement | null = null
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Probe = (): React.ReactElement => {
      const [localRef, setRef] = useForwardedRef<HTMLDivElement>(forwarded)
      useEffect(() => {
        local = localRef.current
      })
      return <div ref={setRef} />
    }
    const { container, unmount } = render(<Probe />)
    const node = container.querySelector("div")
    expect(forwarded.current).toBe(node)
    expect(local).toBe(node)
    unmount()
    expect(forwarded.current).toBeNull()
  })
})

describe("P2 React 19 composed callback cleanup", () => {
  it("returns a callback's cleanup from assignRef", () => {
    const cleanupRef = vi.fn()
    const node = document.createElement("div")
    expect(assignRef(() => cleanupRef, node)).toBe(cleanupRef)
  })
  it("cleans each attached ref once, without sending null to callbacks that returned cleanup", () => {
    const object = createRef<HTMLDivElement>()
    const cleanupRef = vi.fn(),
      callback = vi.fn(() => cleanupRef),
      legacy = vi.fn()
    const merged = mergeRefs(object, callback, legacy)
    const node = document.createElement("div")
    const detach = merged(node)
    expect(typeof detach).toBe("function")
    if (typeof detach !== "function") return
    detach()
    detach()
    expect(cleanupRef).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledExactlyOnceWith(node)
    expect(legacy.mock.calls).toEqual([[node], [null]])
    expect(object.current).toBeNull()
  })
  it("replaces consumer refs with cleanup and keeps stable refs attached on rerender", () => {
    const firstCleanup = vi.fn(),
      secondCleanup = vi.fn()
    const first = vi.fn(() => firstCleanup),
      second = vi.fn(() => secondCleanup)
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Probe = ({ forwarded }: { readonly forwarded: Ref<HTMLDivElement> }) => {
      const [local, callback] = useForwardedRef(forwarded)
      return <div ref={callback} data-local={local.current?.tagName} />
    }
    const view = render(<Probe forwarded={first} />)
    view.rerender(<Probe forwarded={first} />)
    expect(first).toHaveBeenCalledTimes(1)
    expect(firstCleanup).not.toHaveBeenCalled()
    view.rerender(<Probe forwarded={second} />)
    expect(firstCleanup).toHaveBeenCalledTimes(1)
    expect(first).toHaveBeenCalledTimes(1)
    view.unmount()
    expect(secondCleanup).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })
  it("balances StrictMode setup/cleanup cycles", () => {
    const detach = vi.fn(),
      attach = vi.fn((_node: HTMLDivElement | null) => detach)
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Probe = () => {
      const [, callback] = useForwardedRef<HTMLDivElement>(attach)
      return <div ref={callback} />
    }
    const view = render(
      <StrictMode>
        <Probe />
      </StrictMode>,
    )
    const setupCount = attach.mock.calls.length
    expect(setupCount).toBeGreaterThan(0)
    expect(detach).toHaveBeenCalledTimes(setupCount - 1)
    view.unmount()
    expect(detach).toHaveBeenCalledTimes(setupCount)
    expect(attach.mock.calls.every(([node]) => node !== null)).toBe(true)
  })
  it("composes Slot and Button asChild parent/child cleanup", () => {
    const parentCleanup = vi.fn(),
      childCleanup = vi.fn()
    const parent = vi.fn(() => parentCleanup),
      child = vi.fn(() => childCleanup)
    const view = render(
      <Button aria-label="Read example" asChild ref={parent}>
        <a href="/example" ref={child}>
          Read example
        </a>
      </Button>,
    )
    const node = view.container.querySelector("a")
    expect(parent).toHaveBeenCalledExactlyOnceWith(node)
    expect(child).toHaveBeenCalledExactlyOnceWith(node)
    view.unmount()
    expect(parentCleanup).toHaveBeenCalledTimes(1)
    expect(childCleanup).toHaveBeenCalledTimes(1)
    const slotCleanup = vi.fn()
    const slot = render(
      <Slot ref={() => slotCleanup}>
        <button type="button">Child</button>
      </Slot>,
    )
    slot.unmount()
    expect(slotCleanup).toHaveBeenCalledTimes(1)
  })
  it.each([false, true])("honors TextField native branch cleanup (multiline=%s)", (multiline) => {
    const detach = vi.fn(),
      callback = vi.fn(() => detach)
    const view = multiline
      ? render(<TextField multiline aria-label="Notes" ref={callback} />)
      : render(<TextField aria-label="Name" ref={callback} />)
    view.unmount()
    expect(detach).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledTimes(1)
  })
  it.each(["slider", "stepper", "toggle", "picker", "segmented", "progress"])(
    "keeps %s consumer cleanup stable across ordinary updates",
    (component) => {
      const detach = vi.fn(),
        callback = vi.fn(() => detach)
      const control = (disabled: boolean) =>
        component === "slider" ? (
          <Slider aria-label="Volume" ref={callback} disabled={disabled} />
        ) : component === "stepper" ? (
          <Stepper
            incrementLabel={"Count, Increment"}
            decrementLabel={"Count, Decrement"}
            aria-label="Count"
            ref={callback}
            disabled={disabled}
          />
        ) : component === "toggle" ? (
          <Toggle aria-label="Power" ref={callback} disabled={disabled} />
        ) : component === "picker" ? (
          <Picker aria-label="Choice" ref={callback} disabled={disabled} items={[{ value: "one", label: "One" }]} />
        ) : component === "segmented" ? (
          <SegmentedControl aria-label={"SegmentedControl"} ref={callback} disabled={disabled}>
            <SegmentedControl.Item value="one">One</SegmentedControl.Item>
          </SegmentedControl>
        ) : (
          <ProgressIndicator aria-label="Loading" ref={callback} value={disabled ? 0.75 : 0.25} />
        )
      const view = render(control(false))
      view.rerender(control(true))
      expect(callback).toHaveBeenCalledTimes(1)
      expect(detach).not.toHaveBeenCalled()
      view.unmount()
      expect(detach).toHaveBeenCalledTimes(1)
    },
  )
})

describe("P2 composed ref detach idempotence", () => {
  it("does not repeat cleanup or legacy null after returned disposal and repeated null calls", () => {
    const cleanupRef = vi.fn(),
      callback = vi.fn((_node: HTMLDivElement | null) => cleanupRef),
      legacy = vi.fn()
    const object = createRef<HTMLDivElement>()
    const merged = mergeRefs(callback, legacy, object)
    const node = document.createElement("div")
    const detach = merged(node)
    if (typeof detach !== "function") throw new Error("missing composed cleanup")
    detach()
    merged(null)
    merged(null)
    detach()
    expect(cleanupRef).toHaveBeenCalledTimes(1)
    expect(callback.mock.calls).toEqual([[node]])
    expect(legacy.mock.calls).toEqual([[node], [null]])
    expect(object.current).toBeNull()
  })
  it("a stale returned disposer cannot detach a replacement attachment", () => {
    const cleanupRef = vi.fn(),
      callback = vi.fn((_node: HTMLDivElement | null) => cleanupRef)
    const object = createRef<HTMLDivElement>()
    const merged = mergeRefs(callback, object)
    const first = document.createElement("div"),
      second = document.createElement("div")
    const stale = merged(first)
    const current = merged(second)
    if (typeof stale !== "function" || typeof current !== "function") throw new Error("missing composed cleanup")
    stale()
    expect(object.current).toBe(second)
    expect(cleanupRef).toHaveBeenCalledTimes(1)
    current()
    stale()
    expect(cleanupRef).toHaveBeenCalledTimes(2)
    expect(object.current).toBeNull()
  })
})

describe("P3 migrated controls preserve actual ref replacement", () => {
  it.each(["picker", "segmented", "slider", "stepper", "toggle"])(
    "cleans the old %s consumer once and attaches the replacement",
    (name) => {
      const oldCleanup = vi.fn(),
        newCleanup = vi.fn()
      const first = vi.fn((_node: HTMLElement | null) => oldCleanup)
      const second = vi.fn((_node: HTMLElement | null) => newCleanup)
      const control = (ref: typeof first) =>
        name === "picker" ? (
          <Picker aria-label="Choice" items={[{ value: "one", label: "One" }]} ref={ref} />
        ) : name === "segmented" ? (
          <SegmentedControl aria-label={"SegmentedControl"} ref={ref}>
            <SegmentedControl.Item value="one">One</SegmentedControl.Item>
          </SegmentedControl>
        ) : name === "slider" ? (
          <Slider aria-label="Volume" ref={ref} />
        ) : name === "stepper" ? (
          <Stepper
            incrementLabel={"Quantity, Increment"}
            decrementLabel={"Quantity, Decrement"}
            aria-label="Quantity"
            ref={ref}
          />
        ) : (
          <Toggle aria-label="Power" ref={ref} />
        )
      const view = render(control(first))
      const node = first.mock.calls[0]?.[0]
      view.rerender(control(first))
      expect(first).toHaveBeenCalledTimes(1)
      expect(oldCleanup).not.toHaveBeenCalled()
      view.rerender(control(second))
      expect(oldCleanup).toHaveBeenCalledTimes(1)
      expect(first).toHaveBeenCalledTimes(1)
      expect(second).toHaveBeenCalledExactlyOnceWith(node)
      view.unmount()
      expect(oldCleanup).toHaveBeenCalledTimes(1)
      expect(newCleanup).toHaveBeenCalledTimes(1)
    },
  )
})
