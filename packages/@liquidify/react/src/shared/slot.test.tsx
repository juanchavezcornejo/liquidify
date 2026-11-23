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

  it("keeps the slot handler when the child's on* prop is explicitly undefined (slot.tsx:27)", () => {
    // The child carries the `onClick` KEY (so the merge loop calls chain) but
    // its value is undefined, driving the `childHandler === undefined` arm.
    const handler = vi.fn()
    render(
      <Slot onClick={handler}>
        <button type="button" onClick={undefined}>
          go
        </button>
      </Slot>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(handler).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// defaultPrevented cancellation (P0.B4) — the chained handler must respect
// event.defaultPrevented: when the owner (slot) handler cancels the event,
// the child's own handler is NOT invoked.
// ---------------------------------------------------------------------------
describe("Slot — defaultPrevented cancellation", () => {
  it("does NOT invoke the child handler after the owner handler calls preventDefault", () => {
    const ownerHandler = vi.fn((event: Event) => event.preventDefault())
    const childHandler = vi.fn()
    render(
      <Slot onClick={ownerHandler}>
        <button type="button" onClick={childHandler}>
          go
        </button>
      </Slot>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(ownerHandler).toHaveBeenCalledTimes(1)
    expect(childHandler).not.toHaveBeenCalled()
  })

  it("invokes both handlers when the owner handler does not cancel", () => {
    const ownerHandler = vi.fn()
    const childHandler = vi.fn()
    render(
      <Slot onClick={ownerHandler}>
        <button type="button" onClick={childHandler}>
          go
        </button>
      </Slot>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(ownerHandler).toHaveBeenCalledTimes(1)
    expect(childHandler).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// Invalid children paths (P0.B4) — exactly one valid React element, enforced
// in ALL builds. A single-element array must throw, not return null silently.
// ---------------------------------------------------------------------------
describe("Slot — invalid children", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("throws when child is a plain string (not a valid element)", () => {
    expect(() => render(<Slot>{"text"}</Slot>)).toThrow(/single React element/)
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

  it("throws when a single-element ARRAY is passed (must not return null silently)", () => {
    expect(() =>
      render(
        <Slot>
          {[
            <a key="only" href="/x">
              go
            </a>,
          ]}
        </Slot>,
      ),
    ).toThrow(/single React element/)
  })

  it("still throws on invalid children in a production build", () => {
    vi.stubEnv("NODE_ENV", "production")
    expect(() =>
      render(
        <Slot>
          <span>a</span>
          <span>b</span>
        </Slot>,
      ),
    ).toThrow(/single React element/)
    expect(() =>
      render(
        <Slot>
          {[
            <a key="only" href="/x">
              go
            </a>,
          ]}
        </Slot>,
      ),
    ).toThrow(/single React element/)
  })
})

// ---------------------------------------------------------------------------
// disabled leakage (P0.B4) — `disabled` is a form-control attribute. Slot must
// not merge it onto non-form asChild targets (ContextMenu rendered
// `<div disabled="">`); form targets keep it.
// ---------------------------------------------------------------------------
describe("Slot — disabled attribute on asChild targets", () => {
  it("does NOT stamp `disabled` on a non-form element (div)", () => {
    render(
      <Slot disabled data-testid="target">
        <div>x</div>
      </Slot>,
    )
    expect(screen.getByTestId("target")).not.toHaveAttribute("disabled")
  })

  it("does NOT stamp `disabled` on an anchor", () => {
    render(
      <Slot disabled>
        <a href="/x">go</a>
      </Slot>,
    )
    expect(screen.getByRole("link")).not.toHaveAttribute("disabled")
  })

  it("keeps `disabled` on a native form control (button)", () => {
    render(
      <Slot disabled>
        <button type="button">go</button>
      </Slot>,
    )
    expect(screen.getByRole("button")).toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// ARIA / data attribute preservation through the merge (P0.B4)
// ---------------------------------------------------------------------------
describe("Slot — ARIA and data attribute preservation", () => {
  it("preserves slot ARIA and data-* alongside the child's own", () => {
    render(
      <Slot aria-label="Save" data-variant="glass">
        <a href="/x" data-owner="child" aria-describedby="hint">
          go
        </a>
      </Slot>,
    )
    const link = screen.getByRole("link", { name: "Save" })
    expect(link).toHaveAttribute("data-variant", "glass")
    expect(link).toHaveAttribute("data-owner", "child")
    expect(link).toHaveAttribute("aria-describedby", "hint")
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

  it("keeps a memoized merged-ref identity across re-renders (no detach/reattach churn)", () => {
    const calls: (HTMLButtonElement | null)[] = []
    const childRef = (el: HTMLButtonElement | null): void => {
      calls.push(el)
    }
    const slotRef = createRef<HTMLElement>()
    const ui = (label: string) => (
      <Slot ref={slotRef}>
        <button type="button" ref={childRef} aria-label={label}>
          go
        </button>
      </Slot>
    )
    const { rerender } = render(ui("go"))
    expect(calls).toHaveLength(1)
    expect(calls[0]).toBeInstanceOf(HTMLButtonElement)

    // Same ref inputs → the merged ref must be identity-stable, so React must
    // NOT call the child ref with null and then the node again on re-render.
    rerender(ui("go"))
    rerender(ui("go"))
    expect(calls).toHaveLength(1)
  })
})

it("rejects a Fragment with the single concrete element diagnostic", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {})
  expect(() =>
    render(
      <Slot>
        {/* biome-ignore lint/complexity/noUselessFragments: exercise rejection of a fragment child. */}
        <>
          <button type="button">Open</button>
        </>
      </Slot>,
    ),
  ).toThrow(/Fragments are not supported/)
  errors.mockRestore()
})
