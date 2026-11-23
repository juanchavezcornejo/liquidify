import { cleanup, render } from "@testing-library/react"
import { StrictMode, useRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import type { RowBounds } from "./row-bounds"
import { useRowBounds } from "./use-row-bounds"

afterEach(cleanup)

const Harness = ({ bounds }: { readonly bounds: RowBounds | null }) => {
  const ref = useRef<HTMLDivElement>(null)
  useRowBounds(ref, "--lq-text-editor-rows", bounds)
  return <div ref={ref} data-testid="root" />
}

const root = (container: HTMLElement): HTMLElement =>
  container.querySelector<HTMLElement>("[data-testid=root]") as HTMLElement

describe("useRowBounds", () => {
  it("writes both custom properties from the bounds", () => {
    const { container } = render(<Harness bounds={{ min: 6, max: 12 }} />)
    const el = root(container)
    expect(el.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("6")
    expect(el.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("12")
  })

  it("updates both properties when the bounds change", () => {
    const { container, rerender } = render(<Harness bounds={{ min: 2, max: 4 }} />)
    rerender(<Harness bounds={{ min: 3, max: 9 }} />)
    const el = root(container)
    expect(el.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("3")
    expect(el.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("9")
  })

  it("sets and removes each bound independently", () => {
    const { container, rerender } = render(<Harness bounds={{ min: 3 }} />)
    const el = root(container)
    expect(el.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("3")
    expect(el.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("")
    rerender(<Harness bounds={{ max: 9 }} />)
    expect(el.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("")
    expect(el.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("9")
  })

  it("removes both properties when the bounds go null", () => {
    const { container, rerender } = render(<Harness bounds={{ min: 6, max: 12 }} />)
    rerender(<Harness bounds={null} />)
    const el = root(container)
    expect(el.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("")
    expect(el.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("")
  })

  it("writes nothing when the bounds are null from the first render", () => {
    const { container } = render(<Harness bounds={null} />)
    expect(root(container).getAttribute("style")).toBeNull()
  })

  it("leaves one consistent pair under StrictMode's double invoke", () => {
    const { container } = render(
      <StrictMode>
        <Harness bounds={{ min: 4, max: 8 }} />
      </StrictMode>,
    )
    const el = root(container)
    expect(el.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("4")
    expect(el.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("8")
  })

  it("does not throw when the ref never attaches to an element", () => {
    const Detached = () => {
      const ref = useRef<HTMLDivElement>(null)
      useRowBounds(ref, "--lq-text-field-rows", { min: 2, max: 4 })
      return null
    }
    expect(() => render(<Detached />)).not.toThrow()
  })
})
