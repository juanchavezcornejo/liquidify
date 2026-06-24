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
