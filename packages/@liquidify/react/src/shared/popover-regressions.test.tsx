/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { type ReactElement, useLayoutEffect, useRef, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Popover } from "../components/popover/popover"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const trigger = <button type="button">Details</button>

describe("Popover — eligible focus entry", () => {
  // Mutation-Probe: restore Popup's querySelector; an ineligible first control prevents entry.
  const ineligible: [string, ReactElement][] = [
    [
      "hidden control",
      <button type="button" key="hidden" hidden>
        Skip
      </button>,
    ],
    [
      "hidden ancestor",
      <div key="ancestor" hidden>
        <button type="button">Skip</button>
      </div>,
    ],
    [
      "display:none",
      <button type="button" key="display" style={{ display: "none" }}>
        Skip
      </button>,
    ],
    [
      "visibility:hidden ancestor",
      <div key="visibility" style={{ visibility: "hidden" }}>
        <button type="button">Skip</button>
      </div>,
    ],
    [
      "inert subtree",
      <div key="inert" inert>
        <button type="button">Skip</button>
      </div>,
    ],
    [
      "disabled fieldset",
      <fieldset key="disabled" disabled>
        <button type="button">Skip</button>
      </fieldset>,
    ],
    ["hidden input", <input key="input" type="hidden" />],
    [
      "negative tabindex",
      <button type="button" key="negative" tabIndex={-1}>
        Skip
      </button>,
    ],
  ]

  for (const [name, child] of ineligible) {
    it(`skips a ${name} before the visible input`, () => {
      render(
        <Popover aria-label="Popover" trigger={trigger} defaultOpen>
          {child}
          <input aria-label="Draft" />
        </Popover>,
      )
      expect(screen.getByRole("textbox", { name: "Draft" })).toHaveFocus()
    })
  }

  it("uses keyboard order for positive tabindex candidates", () => {
    render(
      <Popover aria-label="Popover" trigger={trigger} defaultOpen>
        {/* biome-ignore lint/a11y/noPositiveTabindex: Adversarial fixture verifies native keyboard ordering. */}
        <button type="button" tabIndex={2}>
          Second
        </button>
        {/* biome-ignore lint/a11y/noPositiveTabindex: Adversarial fixture verifies native keyboard ordering. */}
        <button type="button" tabIndex={1}>
          First
        </button>
      </Popover>,
    )
    expect(screen.getByRole("button", { name: "First" })).toHaveFocus()
  })

  // Mutation-Probe: return after candidate.focus() without checking activeElement.
  it("continues when an eligible candidate does not accept focus", () => {
    render(
      <Popover aria-label="Popover" trigger={trigger} defaultOpen>
        <button
          type="button"
          ref={(node) => {
            if (node) vi.spyOn(node, "focus").mockImplementation(() => {})
          }}
        >
          Unavailable
        </button>
        <input aria-label="Draft" />
      </Popover>,
    )
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveFocus()
  })

  it("focuses the panel when all candidates are ineligible", () => {
    render(
      <Popover aria-label="Popover" trigger={trigger} defaultOpen>
        <button type="button" hidden>
          Hidden
        </button>
        <button type="button" disabled>
          Disabled
        </button>
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveFocus()
  })

  // Mutation-Probe: remove the panel.focus() fallback.
  it("focuses the panel when every eligible candidate rejects focus", () => {
    render(
      <Popover aria-label="Popover" trigger={trigger} defaultOpen>
        <button
          type="button"
          ref={(node) => {
            if (node) vi.spyOn(node, "focus").mockImplementation(() => {})
          }}
        >
          Unavailable
        </button>
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveFocus()
  })

  it("focuses a panel with no interactive children", () => {
    render(
      <Popover aria-label="Popover" trigger={trigger} defaultOpen>
        Read-only details
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveFocus()
  })

  // Mutation-Probe: remove Popup's existing-inside-focus guard.
  it("preserves the caller's chosen focus inside the panel", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Body = (): ReactElement => {
      const ref = useRef<HTMLInputElement>(null)
      useLayoutEffect(() => {
        ref.current?.focus()
      }, [])
      return (
        <>
          <button type="button">First</button>
          <input ref={ref} aria-label="Chosen draft" />
        </>
      )
    }
    render(
      <Popover aria-label="Popover" trigger={trigger} defaultOpen>
        <Body />
      </Popover>,
    )
    expect(screen.getByRole("textbox", { name: "Chosen draft" })).toHaveFocus()
  })
})

describe("Popover — composing Escape preserves editable children", () => {
  // Mutation-Probe: remove the isComposing or keyCode229 guard in Popup's Escape listener.
  for (const controlled of [false, true]) {
    for (const fallback of [false, true]) {
      it(`${controlled ? "controlled" : "uncontrolled"} open preserves composing ${fallback ? "keyCode229" : "isComposing"} Escape`, () => {
        const requests = vi.fn()
        // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
        const Fixture = (): ReactElement => {
          const [open, setOpen] = useState(true)
          return (
            <Popover
              aria-label="Popover"
              trigger={trigger}
              open={controlled ? open : undefined}
              defaultOpen
              onOpenChange={(next) => {
                requests(next)
                setOpen(next)
              }}
            >
              <input aria-label="Draft" defaultValue="Seed" />
            </Popover>
          )
        }
        render(<Fixture />)
        const input = screen.getByRole("textbox", { name: "Draft" })
        fireEvent.change(input, { target: { value: "編集中の候補" } })
        fireEvent.compositionStart(input)
        const event = new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
          isComposing: !fallback,
          keyCode: fallback ? 229 : 27,
        })
        fireEvent(input, event)
        expect(event.defaultPrevented).toBe(false)
        expect(requests).not.toHaveBeenCalled()
        expect(screen.getByRole("textbox", { name: "Draft" })).toBe(input)
        expect(input).toHaveValue("編集中の候補")
        expect(input).toHaveFocus()
        expect(screen.getByRole("dialog")).toBeInTheDocument()
        fireEvent.compositionEnd(input)
        fireEvent.keyDown(input, { key: "Escape" })
        expect(requests).toHaveBeenCalledExactlyOnceWith(false)
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
        expect(screen.getByRole("button", { name: "Details" })).toHaveFocus()
      })
    }
  }
})
