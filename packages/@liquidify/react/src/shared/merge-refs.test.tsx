import { cleanup, render } from "@testing-library/react"
import { createRef, useEffect } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { assignRef, mergeRefs, useForwardedRef } from "./merge-refs"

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
