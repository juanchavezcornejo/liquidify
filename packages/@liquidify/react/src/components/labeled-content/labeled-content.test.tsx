/**
 * Failing-first unit suite for the LabeledContent component (LQ-tbd).
 *
 * Tests are derived from spec.md: the `role="group"` + `aria-labelledby`
 * named-group relationship, the `value` / `children` mutually
 * exclusive trailing-content shapes (both `color="secondary"`), the
 * `label-node` composite-label shape (unwrapped, caller-owned typography),
 * the glass-free contract (no `lq-glass` class ever mounts, though
 * `useGlass()` is still called every render per ADR-0012 D3), ref
 * forwarding, and className composition.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip the `align` default in labeled-content.tsx
 * from `"baseline"` to `"center"` — the "defaults align to baseline" test
 * goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactElement, Ref } from "react"
import { createRef, StrictMode, useEffect, useState } from "react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { LabeledContent, type LabeledContentProps } from "./labeled-content"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Anatomy & accessible-name wiring (spec ## Accessibility, ## Anatomy)
// ---------------------------------------------------------------------------
describe("LabeledContent — anatomy & accessibility", () => {
  it("renders role=group", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("wires aria-labelledby to the label element's id", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    const labelEl = document.getElementById(labelledby as string)
    expect(labelEl).toHaveClass("lq-labeled-content-label")
    expect(labelEl).toHaveTextContent("Version")
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<LabeledContent label="Version" value="2.6.0" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Label — string vs. composite ReactNode (spec ## Anatomy, ## States)
// ---------------------------------------------------------------------------
describe("LabeledContent — label", () => {
  it("renders a string label through Text, color=primary", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const text = screen.getByText("Version")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "primary")
  })

  it("renders a composite ReactNode label unwrapped (caller owns typography/icon)", () => {
    render(
      <LabeledContent
        label={
          <>
            <Icon name="dot-radiowaves-right" />
            Bluetooth
          </>
        }
        value="On"
      />,
    )
    const group = screen.getByRole("group")
    expect(group.querySelector("svg")).toBeInTheDocument()
    expect(screen.getByText("Bluetooth")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Trailing content — value vs. children, mutually exclusive
//    (spec ## Anatomy, ## States, Acceptance criteria #7)
// ---------------------------------------------------------------------------
describe("LabeledContent — value / children", () => {
  it("renders the value-string path trailing, color=secondary", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const text = screen.getByText("2.6.0")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("renders a bare string children through TextLabel, color=secondary", () => {
    render(<LabeledContent label="Storage">128 GB</LabeledContent>)
    const text = screen.getByText("128 GB")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("renders a bare number children through TextLabel, color=secondary", () => {
    render(<LabeledContent label="Count">{42}</LabeledContent>)
    const text = screen.getByText("42")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("passes a ReactNode children through unwrapped (no second .lq-text cascade)", () => {
    render(
      <LabeledContent label="Downloaded">
        <time dateTime="2026-07-07" data-testid="formatted-date">
          7 Jul
        </time>
      </LabeledContent>,
    )
    const node = screen.getByTestId("formatted-date")
    expect(node.tagName).toBe("TIME")
    expect(node).not.toHaveClass("lq-text")
    expect(screen.getByText("7 Jul")).toBeInTheDocument()
  })

  it("value wins when both value and children are supplied", () => {
    render(
      <LabeledContent label="Version" value="2.6.0">
        ignored
      </LabeledContent>,
    )
    expect(screen.getByText("2.6.0")).toBeInTheDocument()
    expect(screen.queryByText("ignored")).not.toBeInTheDocument()
  })

  it("renders nothing trailing when neither value nor children is supplied", () => {
    render(<LabeledContent label="Version" />)
    const value = document.querySelector(".lq-labeled-content-value") as HTMLElement
    expect(value).toBeInTheDocument()
    expect(value).toBeEmptyDOMElement()
  })
})

// ---------------------------------------------------------------------------
// 4. Glass-free — LabeledContent renders no glass surface (spec ## Variants)
// ---------------------------------------------------------------------------
describe("LabeledContent — glass-free", () => {
  it("renders no lq-glass class or data-glass-* attributes", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const group = screen.getByRole("group")
    expect(group).not.toHaveClass("lq-glass")
    expect(group).not.toHaveAttribute("data-glass-material")
    expect(group).not.toHaveAttribute("data-glass-perf")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<LabeledContent label="Version" value="2.6.0" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 4b. Align — baseline (default) vs. center (spec ## Variants)
//     Absorbed from the removed Form.Body.Row: `center` seats a control
//     (Toggle/Slider/Picker) against a label; `baseline` is text-on-text.
// ---------------------------------------------------------------------------
describe("LabeledContent — align", () => {
  it("defaults align to baseline", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    expect(screen.getByRole("group")).toHaveAttribute("data-align", "baseline")
  })

  it("reflects align=center on the root data-align", () => {
    render(<LabeledContent label="Version" value="2.6.0" align="center" />)
    expect(screen.getByRole("group")).toHaveAttribute("data-align", "center")
  })

  it("seats a control child unwrapped in the trailing slot", () => {
    render(
      <LabeledContent label="Notifications" align="center">
        <button type="button" data-testid="control">
          on
        </button>
      </LabeledContent>,
    )
    const control = screen.getByTestId("control")
    expect(control.tagName).toBe("BUTTON")
    expect(control).not.toHaveClass("lq-text")
    const value = document.querySelector(".lq-labeled-content-value") as HTMLElement
    expect(value).toContainElement(control)
  })
})

// ---------------------------------------------------------------------------
// 5. className composition & ref forwarding
// ---------------------------------------------------------------------------
describe("LabeledContent — className & ref", () => {
  it("applies the lq-labeled-content class and no literal 'undefined'", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const el = screen.getByRole("group")
    expect(el.className).toContain("lq-labeled-content")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<LabeledContent label="Version" value="2.6.0" className="custom-row" />)
    const classes = screen.getByRole("group").className.split(/\s+/)
    expect(classes).toContain("lq-labeled-content")
    expect(classes).toContain("custom-row")
  })

  it("forwards an object ref to the rendered root <div> — typed Ref<HTMLDivElement> (charter §4)", () => {
    const ref = createRef<HTMLDivElement>()
    render(<LabeledContent label="Version" value="2.6.0" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-labeled-content")
    expect(ref.current).toHaveAttribute("role", "group")
  })

  it("type-level: ref narrows to Ref<HTMLDivElement> (charter §4 rule 1/2)", () => {
    expectTypeOf<LabeledContentProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
  })

  it("type-rejects a ref typed to the wrong element (@ts-expect-error)", () => {
    // The semantic root is a <div>; a Ref<HTMLSpanElement> must not be accepted.
    const wrong = createRef<HTMLSpanElement>()
    render(
      <LabeledContent
        label="Version"
        value="2.6.0"
        // @ts-expect-error — ref narrows to Ref<HTMLDivElement> (charter §4)
        ref={wrong}
      />,
    )
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("type-rejects a size prop — LabeledContentProps does not extend SizedControlProps (@ts-expect-error)", () => {
    render(
      <LabeledContent
        label="Version"
        value="2.6.0"
        // @ts-expect-error — LabeledContent is non-sizable, extends ControlProps not SizedControlProps
        size="large"
      />,
    )
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <LabeledContent
        label="Version"
        value="2.6.0"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})

// ---------------------------------------------------------------------------
// 6. labelProps / valueProps typography seams (charter §2, spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("LabeledContent — labelProps / valueProps seams", () => {
  it("labelProps overrides the string-label TextLabel's default primary/weight axes", () => {
    render(<LabeledContent label="Version" value="2.6.0" labelProps={{ weight: "regular", color: "secondary" }} />)
    const label = screen.getByText("Version")
    expect(label).toHaveAttribute("data-color", "secondary")
    expect(label).toHaveAttribute("data-weight", "regular")
  })

  it("labelProps is ignored on a composite ReactNode label (passes through unwrapped)", () => {
    render(
      <LabeledContent
        label={
          <>
            <Icon name="dot-radiowaves-right" />
            Bluetooth
          </>
        }
        value="On"
        labelProps={{ color: "secondary", weight: "bold" }}
      />,
    )
    const group = screen.getByRole("group")
    expect(group.querySelector("svg")).toBeInTheDocument()
    const bluetooth = screen.getByText("Bluetooth")
    expect(bluetooth).not.toHaveClass("lq-text")
    expect(bluetooth).not.toHaveAttribute("data-color")
  })

  it("valueProps overrides the value-string TextLabel's default secondary color", () => {
    render(<LabeledContent label="Version" value="2.6.0" valueProps={{ color: "primary" }} />)
    const value = screen.getByText("2.6.0")
    expect(value).toHaveAttribute("data-color", "primary")
  })

  it("valueProps overrides a bare-string children TextLabel's default secondary color", () => {
    render(
      <LabeledContent label="Storage" valueProps={{ color: "primary" }}>
        128 GB
      </LabeledContent>,
    )
    const value = screen.getByText("128 GB")
    expect(value).toHaveAttribute("data-color", "primary")
  })

  it("valueProps is ignored on a ReactNode children (passes through unwrapped)", () => {
    render(
      <LabeledContent label="Downloaded" valueProps={{ color: "primary" }}>
        <time dateTime="2026-07-07" data-testid="formatted-date">
          7 Jul
        </time>
      </LabeledContent>,
    )
    const node = screen.getByTestId("formatted-date")
    expect(node).not.toHaveClass("lq-text")
    expect(node).not.toHaveAttribute("data-color")
  })
})

// ---------------------------------------------------------------------------
// 7. value / children mutual-exclusivity dev enforcement
//    (audit §7 P2 line 266, charter §8, spec Acceptance #7)
// ---------------------------------------------------------------------------
describe("LabeledContent — value/children exclusivity (dev warning)", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("both value and children supplied: dev console.error fires AND value wins in the DOM", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <LabeledContent label="Version" value="2.6.0">
        ignored
      </LabeledContent>,
    )
    expect(spy).toHaveBeenCalled()
    expect(spy.mock.calls.map((c) => String(c[0])).join("\n")).toMatch(/value.*children|children.*value/i)
    expect(screen.getByText("2.6.0")).toBeInTheDocument()
    expect(screen.queryByText("ignored")).not.toBeInTheDocument()
  })

  it('value="" (empty) + children supplied: dev console.error fires and the empty value wins deterministically', () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <LabeledContent label="Version" value="">
        ignored
      </LabeledContent>,
    )
    expect(spy).toHaveBeenCalled()
    expect(screen.queryByText("ignored")).not.toBeInTheDocument()
    const value = document.querySelector(".lq-labeled-content-value") as HTMLElement
    expect(value).toHaveTextContent("")
  })

  it('value="" alone (no children): renders an empty value slot with no warning', () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(<LabeledContent label="Version" value="" />)
    expect(spy).not.toHaveBeenCalled()
    const value = document.querySelector(".lq-labeled-content-value") as HTMLElement
    expect(value).toHaveTextContent("")
  })
})

// ---------------------------------------------------------------------------
// 8. §8 contracts — controlled matrix (N/A, one-direction only), StrictMode
// ---------------------------------------------------------------------------
describe("LabeledContent — §8 contract: one-direction content, StrictMode", () => {
  it("a parent re-render from value to children updates the trailing slot with no retained internal state", () => {
    const { rerender } = render(<LabeledContent label="Version" value="a" />)
    expect(screen.getByText("a")).toBeInTheDocument()
    rerender(<LabeledContent label="Version">b</LabeledContent>)
    expect(screen.queryByText("a")).not.toBeInTheDocument()
    expect(screen.getByText("b")).toBeInTheDocument()
  })

  it("type-level: LabeledContentProps has no onChange / callback prop (non-interactive)", () => {
    expectTypeOf<LabeledContentProps>().not.toHaveProperty("onChange")
  })

  it("StrictMode double-invoke mounts exactly one role=group with a stable, resolvable aria-labelledby", () => {
    render(
      <StrictMode>
        <LabeledContent label="Version" value="2.6.0" />
      </StrictMode>,
    )
    expect(screen.getAllByRole("group")).toHaveLength(1)
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(document.getElementById(labelledby as string)).toBeInTheDocument()
  })

  it("an arbitrary ReactNode children renders without a dev console.error (children role: content is free-form)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <LabeledContent label="Downloaded">
        <time dateTime="2026-07-07">7 Jul</time>
      </LabeledContent>,
    )
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})

it("preserves caller draft, focus and label ID across keyed rerenders in root StrictMode", () => {
  let attached = 0,
    detached = 0,
    mounted = 0,
    unmounted = 0
  const ref = (node: HTMLDivElement | null) => {
    if (node) {
      attached++
      return () => {
        detached++
      }
    }
  }
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  function Child(): ReactElement {
    const [value, setValue] = useState("draft")
    useEffect(() => {
      mounted++
      return () => {
        unmounted++
      }
    }, [])
    return <input aria-label="Draft" value={value} onChange={(event) => setValue(event.target.value)} />
  }
  const tree = (reverse = false): ReactElement => (
    <StrictMode>
      {(reverse ? ["b", "a"] : ["a", "b"]).map((id) => (
        <LabeledContent key={id} label={id} ref={id === "a" ? ref : undefined} align={reverse ? "center" : "baseline"}>
          <Child />
        </LabeledContent>
      ))}
    </StrictMode>
  )
  const ui = render(tree())
  const input = screen.getByRole("group", { name: "a" }).querySelector("input")
  if (!input) throw new Error("Expected the keyed draft input")
  const id = screen.getByRole("group", { name: "a" }).getAttribute("aria-labelledby")
  fireEvent.change(input, { target: { value: "edited" } })
  input.focus()
  ui.rerender(tree(true))
  expect(screen.getAllByLabelText("Draft")[1]).toBe(input)
  expect((input as HTMLInputElement).value).toBe("edited")
  expect(document.activeElement).toBe(input)
  expect(screen.getByRole("group", { name: "a" }).getAttribute("aria-labelledby")).toBe(id)
  expect(attached - detached).toBe(1)
  ui.unmount()
  expect(attached).toBe(detached)
  expect(mounted).toBe(unmounted)
})

it("cleans up the previous React 19 callback ref when its owner changes", () => {
  const calls: string[] = []
  const ref = (id: string) => (node: HTMLDivElement | null) => {
    if (node) {
      calls.push(`${id}+`)
      return () => {
        calls.push(`${id}-`)
      }
    }
  }
  const a = ref("a"),
    b = ref("b")
  const ui = render(<LabeledContent label="Ref" ref={a} />)
  ui.rerender(<LabeledContent label="Ref" ref={b} />)
  expect(calls).toEqual(["a+", "a-", "b+"])
  ui.unmount()
  expect(calls).toEqual(["a+", "a-", "b+", "b-"])
})

it("automatically identifies a composite label while retaining an independently named child", () => {
  render(
    <LabeledContent label={<span>Notifications</span>}>
      <input type="checkbox" aria-label="Enable notifications" />
    </LabeledContent>,
  )
  const group = screen.getByRole("group", { name: "Notifications" })
  const label = document.getElementById(group.getAttribute("aria-labelledby") ?? "")
  expect(label?.className).toBe("lq-labeled-content-label")
  expect(label?.textContent).toBe("Notifications")
  expect(screen.getByRole("checkbox", { name: "Enable notifications" }).parentElement?.parentElement).toBe(group)
})
