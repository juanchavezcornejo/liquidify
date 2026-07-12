/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Slot } from "./slot"

afterEach(cleanup)

// ---------------------------------------------------------------------------
// chain() — three branches: both-defined, own-only, child-only
// ---------------------------------------------------------------------------
describe("Slot — chain()", () => {
  it("chains slot onClick + child onClick — both fire in order", () => {
    const calls: string[] = []
    const slotHandler = vi.fn(() => calls.push("slot"))
    const childHandler = vi.fn(() => calls.push("child"))
    render(
      <Slot onClick={slotHandler}>
        <button type="button" onClick={childHandler}>
          go
        </button>
      </Slot>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(slotHandler).toHaveBeenCalledTimes(1)
    expect(childHandler).toHaveBeenCalledTimes(1)
    expect(calls).toEqual(["slot", "child"])
  })

  it("uses slot handler when child has no onClick", () => {
    const handler = vi.fn()
    render(
      <Slot onClick={handler}>
        <button type="button">go</button>
      </Slot>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it("uses child handler when slot has no onClick", () => {
    const handler = vi.fn()
    render(
      <Slot>
        <button type="button" onClick={handler}>
          go
        </button>
      </Slot>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(handler).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// Invalid children paths
// ---------------------------------------------------------------------------
describe("Slot — invalid children", () => {
  it("renders null when child is a plain string", () => {
    const { container } = render(<Slot>{"text"}</Slot>)
    expect(container.firstChild).toBeNull()
  })

  it("throws in dev when multiple element children are passed", () => {
    expect(() =>
      render(
        <Slot>
          <span>a</span>
          <span>b</span>
        </Slot>,
      ),
    ).toThrow("Slot expects a single React element child")
  })
})

// ---------------------------------------------------------------------------
// Prop merge rules (className, style, other)
// ---------------------------------------------------------------------------
describe("Slot — prop merges", () => {
  it("concatenates className — slot first, child second", () => {
    const { container } = render(
      <Slot className="surface">
        <div className="brand">x</div>
      </Slot>,
    )
    const el = container.firstChild as HTMLElement
    expect(el.className).toContain("surface")
    expect(el.className).toContain("brand")
  })

  it("merges style — child value wins on collision", () => {
    const { container } = render(
      <Slot style={{ color: "red", fontWeight: "bold" }}>
        <div style={{ color: "blue" }}>x</div>
      </Slot>,
    )
    const el = container.firstChild as HTMLElement
    expect(el.style.color).toBe("blue")
    expect(el.style.fontWeight).toBe("bold")
  })

  it("child prop wins over slot default for non-className/style keys", () => {
    render(
      <Slot data-testid="slot-id">
        <div data-testid="child-id">x</div>
      </Slot>,
    )
    expect(screen.getByTestId("child-id")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Ref forwarding
// ---------------------------------------------------------------------------
describe("Slot — ref forwarding", () => {
  it("forwards an object ref to the child element", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Slot ref={ref}>
        <button type="button">go</button>
      </Slot>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it("forwards a callback ref to the child element", () => {
    let node: HTMLButtonElement | null = null
    render(
      <Slot
        ref={(el: HTMLButtonElement | null) => {
          node = el
        }}
      >
        <button type="button">go</button>
      </Slot>,
    )
    expect(node).toBeInstanceOf(HTMLButtonElement)
  })
})
