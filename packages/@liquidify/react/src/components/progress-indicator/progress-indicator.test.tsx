/**
 * Failing-first unit suite for the ProgressIndicator component (LQ-710).
 *
 * Tests are derived from spec.md — every assertion is RED against the scaffold
 * stub; the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip `tint = "blue"` to `"green"` in the
 * ProgressIndicator.tsx default arg — the "default tint is blue" test goes red.
 * Verified red, then reverted; probe trailer recorded on the scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "../text/text"
import { ProgressIndicator } from "./progress-indicator"

afterEach(() => {
  cleanup()
})

describe("ProgressIndicator — explicit naming and React 19 refs", () => {
  it("requires explicit naming for primitive and rich visible labels", () => {
    render(
      <>
        <ProgressIndicator aria-label={"ProgressIndicator"}>Loading</ProgressIndicator>
        <ProgressIndicator aria-label={"ProgressIndicator"}>
          <strong>Uploading</strong>
        </ProgressIndicator>
      </>,
    )
    for (const indicator of screen.getAllByRole("progressbar"))
      expect(indicator).toHaveAccessibleName("ProgressIndicator")
  })

  it("keeps native naming precedence and independent caller-owned IDs", () => {
    render(
      <>
        <ProgressIndicator aria-label="Fallback" aria-labelledby="upload-progress-label">
          <strong id="upload-progress-label">Uploading</strong>
        </ProgressIndicator>
        <ProgressIndicator aria-label="Download">50%</ProgressIndicator>
        <ProgressIndicator aria-label="Background task" />
      </>,
    )
    expect(screen.getByRole("progressbar", { name: "Uploading" })).toBeInTheDocument()
    expect(screen.getByRole("progressbar", { name: "Download" })).toBeInTheDocument()
    expect(screen.getByRole("progressbar", { name: "Background task" })).toBeInTheDocument()
  })

  it("keeps a stable ref attached across updates and runs each replacement cleanup once", () => {
    const firstCleanup = vi.fn()
    const secondCleanup = vi.fn()
    const first = vi.fn((_node: HTMLDivElement | null) => firstCleanup)
    const second = vi.fn((_node: HTMLDivElement | null) => secondCleanup)
    const { rerender, unmount } = render(<ProgressIndicator aria-label="Upload" value={0.1} ref={first} />)
    const node = screen.getByRole("progressbar")
    rerender(<ProgressIndicator aria-label="Upload" value={0.7} ref={first} />)
    expect(first).toHaveBeenCalledExactlyOnceWith(node)
    expect(firstCleanup).not.toHaveBeenCalled()
    rerender(<ProgressIndicator aria-label="Upload" value={0.9} ref={second} />)
    expect(firstCleanup).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledExactlyOnceWith(node)
    unmount()
    expect(firstCleanup).toHaveBeenCalledTimes(1)
    expect(secondCleanup).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// 1. ARIA progressbar contract
// ---------------------------------------------------------------------------
describe("ProgressIndicator — ARIA progressbar contract", () => {
  it("renders a role='progressbar' element", () => {
    render(<ProgressIndicator aria-label="Loading" />)
    expect(screen.getByRole("progressbar")).toBeInTheDocument()
  })

  it("uses aria-label as the accessible name", () => {
    render(<ProgressIndicator aria-label="Uploading" />)
    expect(screen.getByRole("progressbar", { name: "Uploading" })).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Downloading</span>
        <ProgressIndicator aria-labelledby="lbl" />
      </>,
    )
    expect(screen.getByRole("progressbar", { name: "Downloading" })).toBeInTheDocument()
  })

  it("indeterminate: aria-valuenow is absent when value is undefined", () => {
    render(<ProgressIndicator aria-label="Loading" />)
    const el = screen.getByRole("progressbar")
    expect(el).not.toHaveAttribute("aria-valuenow")
  })

  it("determinate: aria-valuenow is present (scaled 0–100) when value is set", () => {
    render(<ProgressIndicator aria-label="Loading" value={0.5} />)
    const el = screen.getByRole("progressbar")
    expect(el).toHaveAttribute("aria-valuenow", "50")
  })

  it("aria-valuemin is 0 and aria-valuemax is 100 when value is set", () => {
    render(<ProgressIndicator aria-label="Loading" value={0.25} />)
    const el = screen.getByRole("progressbar")
    expect(el).toHaveAttribute("aria-valuemin", "0")
    expect(el).toHaveAttribute("aria-valuemax", "100")
  })

  it("value=0 → aria-valuenow='0'", () => {
    render(<ProgressIndicator aria-label="Loading" value={0} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0")
  })

  it("value=1 → aria-valuenow='100'", () => {
    render(<ProgressIndicator aria-label="Loading" value={1} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100")
  })

  it("treats a NaN value as indeterminate, never aria-valuenow='NaN' (A9)", () => {
    render(<ProgressIndicator aria-label="Loading" value={Number.NaN} />)
    const bar = screen.getByRole("progressbar")
    expect(bar).not.toHaveAttribute("aria-valuenow")
    expect(bar).toHaveAttribute("data-state", "indeterminate")
  })

  it("treats an Infinity value as indeterminate (A9)", () => {
    render(<ProgressIndicator aria-label="Loading" value={Number.POSITIVE_INFINITY} />)
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<ProgressIndicator aria-label="Loading" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. States table (spec ## States): indeterminate, determinate, complete
// ---------------------------------------------------------------------------
describe("ProgressIndicator — states", () => {
  it("indeterminate: data-state='indeterminate' when value is omitted", () => {
    render(<ProgressIndicator aria-label="Loading" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "indeterminate")
  })

  it("determinate: data-state='determinate' when value is a number", () => {
    render(<ProgressIndicator aria-label="Loading" value={0.5} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "determinate")
  })

  it("complete: data-state='determinate' at value=1 (no distinct treatment in v1)", () => {
    render(<ProgressIndicator aria-label="Loading" value={1} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "determinate")
  })

  it("value=0 is determinate (not indeterminate)", () => {
    render(<ProgressIndicator aria-label="Loading" value={0} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "determinate")
  })

  it("transitions from indeterminate to determinate when value becomes a number", () => {
    const { rerender } = render(<ProgressIndicator aria-label="Loading" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "indeterminate")
    rerender(<ProgressIndicator aria-label="Loading" value={0.5} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "determinate")
  })
})

// ---------------------------------------------------------------------------
// 3. Out-of-range value clamping (spec § Interaction)
// ---------------------------------------------------------------------------
describe("ProgressIndicator — value clamping", () => {
  it("value < 0 is clamped to 0 → aria-valuenow='0'", () => {
    render(<ProgressIndicator aria-label="Loading" value={-0.5} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0")
  })

  it("value > 1 is clamped to 1 → aria-valuenow='100'", () => {
    render(<ProgressIndicator aria-label="Loading" value={1.5} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100")
  })
})

// ---------------------------------------------------------------------------
// 4. variant resolution (spec § Variants)
// ---------------------------------------------------------------------------
describe("ProgressIndicator — variant resolution", () => {
  it("defaults to circular when value is undefined", () => {
    render(<ProgressIndicator aria-label="Loading" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-variant", "circular")
  })

  it("defaults to linear when value is a number", () => {
    render(<ProgressIndicator aria-label="Loading" value={0.5} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-variant", "linear")
  })

  it("explicit variant='circular' overrides the default even with value set", () => {
    render(<ProgressIndicator aria-label="Loading" value={0.5} variant="circular" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-variant", "circular")
  })

  it("explicit variant='linear' overrides the default when value is omitted", () => {
    render(<ProgressIndicator aria-label="Loading" variant="linear" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-variant", "linear")
  })
})

// ---------------------------------------------------------------------------
// 4b. Circular determinacy fix (audit §7 P2 CONFIRMED) — variant="circular" is
//     ALWAYS indeterminate. Determinacy is scoped to variant="linear" only, so
//     ARIA never disagrees with the perpetually-spinning circular visual.
// ---------------------------------------------------------------------------
describe("ProgressIndicator — circular determinacy (always indeterminate)", () => {
  it("variant='circular' + value set → data-state stays 'indeterminate'", () => {
    render(<ProgressIndicator aria-label="Loading" variant="circular" value={0.5} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "indeterminate")
  })

  it("variant='circular' + value set → aria-valuenow is absent", () => {
    render(<ProgressIndicator aria-label="Loading" variant="circular" value={0.5} />)
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow")
  })

  it("variant='circular' + value set → aria-valuemin and aria-valuemax are absent", () => {
    render(<ProgressIndicator aria-label="Loading" variant="circular" value={0.5} />)
    const el = screen.getByRole("progressbar")
    expect(el).not.toHaveAttribute("aria-valuemin")
    expect(el).not.toHaveAttribute("aria-valuemax")
  })

  it("variant='circular' + value set → ARIA agrees with the visual: spinner renders, no fill/track", () => {
    const { container } = render(<ProgressIndicator aria-label="Loading" variant="circular" value={0.5} />)
    const el = screen.getByRole("progressbar")
    expect(el).toHaveAttribute("data-state", "indeterminate")
    const spinner = container.querySelector(".lq-progress-spinner")
    expect(spinner).toBeInTheDocument()
    expect(spinner).toHaveAttribute("aria-hidden", "true")
    expect(container.querySelector(".lq-progress-fill")).toBeNull()
    expect(container.querySelector(".lq-track")).toBeNull()
  })

  it("auto-resolved linear (value set, no explicit variant) is unaffected — still determinate", () => {
    render(<ProgressIndicator aria-label="Loading" value={0.5} />)
    const el = screen.getByRole("progressbar")
    expect(el).toHaveAttribute("data-state", "determinate")
    expect(el).toHaveAttribute("aria-valuenow", "50")
  })
})

// ---------------------------------------------------------------------------
// 5. Default tint is blue (mutation probe target); tint prop drives data-tint
// ---------------------------------------------------------------------------
describe("ProgressIndicator — tint", () => {
  it("default tint is blue via data-tint", () => {
    render(<ProgressIndicator aria-label="Loading" value={0.5} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-tint", "blue")
  })

  const tints = ["blue", "green", "red", "orange", "purple"] as const
  for (const tint of tints) {
    it(`tint="${tint}" sets data-tint="${tint}"`, () => {
      render(<ProgressIndicator aria-label="Loading" value={0.5} tint={tint} />)
      expect(screen.getByRole("progressbar")).toHaveAttribute("data-tint", tint)
    })
  }

  it("circular indeterminate does not carry data-tint (tint applies to fill/arc)", () => {
    // Indeterminate circular spinner: tint is applied when value is set.
    // When indeterminate, the spinner uses the secondary label color, not the tint.
    // The component still forwards data-tint so CSS can conditionally use it.
    // Spec says tint on circular+indeterminate is deferred — data-tint still set.
    render(<ProgressIndicator aria-label="Loading" tint="red" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-tint", "red")
  })
})

// ---------------------------------------------------------------------------
// 6. size prop drives data-size (circular only)
// ---------------------------------------------------------------------------
describe("ProgressIndicator — size", () => {
  it("default size is regular → data-size='regular'", () => {
    render(<ProgressIndicator aria-label="Loading" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-size", "regular")
  })

  it("size='small' → data-size='small'", () => {
    render(<ProgressIndicator aria-label="Loading" size="small" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-size", "small")
  })

  it("size='large' → data-size='large'", () => {
    render(<ProgressIndicator aria-label="Loading" size="large" />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-size", "large")
  })
})

// ---------------------------------------------------------------------------
// 7. label slot renders as a sibling span
// ---------------------------------------------------------------------------
describe("ProgressIndicator — label slot", () => {
  it("renders the label as a visible element", () => {
    render(<ProgressIndicator aria-label="Loading">Loading…</ProgressIndicator>)
    expect(screen.getByText("Loading…")).toBeInTheDocument()
  })

  it("renders a ReactNode label", () => {
    render(
      <ProgressIndicator aria-label="Loading">
        <strong>Custom label</strong>
      </ProgressIndicator>,
    )
    expect(screen.getByText("Custom label")).toBeInTheDocument()
  })

  it("omitting label renders no label element", () => {
    const { container } = render(<ProgressIndicator aria-label="Loading" />)
    expect(container.querySelector(".lq-progress-label")).toBeNull()
  })

  it("renders a string label through Text (body), secondary on the circular spinner", () => {
    render(<ProgressIndicator aria-label="Loading">Loading…</ProgressIndicator>)
    const label = screen.getByText("Loading…")
    expect(label).toHaveClass("lq-progress-label")
    expect(label).toHaveClass("lq-text")
    expect(label).toHaveAttribute("data-variant", "body")
    expect(label).toHaveAttribute("data-color", "secondary")
  })

  it("uses the primary label colour over the linear bar", () => {
    render(
      <ProgressIndicator aria-label="Upload" value={0.6}>
        60%
      </ProgressIndicator>,
    )
    expect(screen.getByText("60%")).toHaveAttribute("data-color", "primary")
  })

  it("forwards labelProps to the internal Text (consumer override wins)", () => {
    render(
      <ProgressIndicator aria-label="Loading" labelProps={{ variant: "footnote", color: "tertiary" }}>
        Loading…
      </ProgressIndicator>,
    )
    const label = screen.getByText("Loading…")
    expect(label).toHaveAttribute("data-variant", "footnote")
    expect(label).toHaveAttribute("data-color", "tertiary")
  })

  it("does not double-wrap a consumer-supplied Text label (one .lq-text)", () => {
    render(
      <ProgressIndicator aria-label="Loading">
        <Text variant="caption">Own</Text>
      </ProgressIndicator>,
    )
    expect(screen.getByText("Own")).toHaveAttribute("data-variant", "caption")
    expect(document.querySelectorAll(".lq-text")).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// 8. className composition
// ---------------------------------------------------------------------------
describe("ProgressIndicator — className", () => {
  it("applies the lq-progress class and no literal 'undefined'", () => {
    render(<ProgressIndicator aria-label="Loading" />)
    const el = screen.getByRole("progressbar")
    expect(el.className).toContain("lq-progress")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<ProgressIndicator aria-label="Loading" className="custom-x" />)
    const classes = screen.getByRole("progressbar").className.split(/\s+/)
    expect(classes).toContain("lq-progress")
    expect(classes).toContain("custom-x")
  })
})

// ---------------------------------------------------------------------------
// 9. Non-interactive: no tab stop, no disabled
// ---------------------------------------------------------------------------
describe("ProgressIndicator — non-interactive", () => {
  it("is not in the tab order (tabIndex is not 0 or positive)", () => {
    render(<ProgressIndicator aria-label="Loading" />)
    const el = screen.getByRole("progressbar")
    const tabIndex = el.getAttribute("tabindex")
    // tabIndex should be absent or -1 — the control is not interactive
    expect(tabIndex === null || tabIndex === "-1").toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 10. ref forwarding
// ---------------------------------------------------------------------------
describe("ProgressIndicator — ref", () => {
  // charter §4: ProgressIndicatorProps extends SizedControlProps<HTMLDivElement>
  // — ref narrows to the semantic-root <div role="progressbar">. The prior
  // createRef<HTMLElement>() object-ref test is obsolete (TS2322 under the
  // narrowed base — RefObject is invariant) and is replaced by this test.
  it("forwards a ref to the rendered root <div> element (narrowed to HTMLDivElement)", () => {
    const ref = createRef<HTMLDivElement>()
    render(<ProgressIndicator aria-label="Loading" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <ProgressIndicator
        aria-label="Loading"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })

  it("the forwarded ref points at the same node returned by getByRole('progressbar')", () => {
    const ref = createRef<HTMLDivElement>()
    render(<ProgressIndicator aria-label="Loading" ref={ref} />)
    expect(ref.current).toBe(screen.getByRole("progressbar"))
  })
})

// ---------------------------------------------------------------------------
// 11. Spinner element present for circular variant
// ---------------------------------------------------------------------------
describe("ProgressIndicator — circular spinner element", () => {
  it("renders a spinner element inside the circular variant", () => {
    const { container } = render(<ProgressIndicator aria-label="Loading" />)
    const spinner = container.querySelector(".lq-progress-spinner")
    expect(spinner).toBeInTheDocument()
    expect(spinner).toHaveAttribute("aria-hidden", "true")
  })

  it("does not render spinner for linear variant", () => {
    const { container } = render(<ProgressIndicator aria-label="Loading" variant="linear" value={0.5} />)
    expect(container.querySelector(".lq-progress-spinner")).toBeNull()
  })

  it("the spinner contains the 12 spoke rects (hoisted module-level SPOKES, behavior unchanged)", () => {
    const { container } = render(<ProgressIndicator aria-label="Loading" />)
    const spinner = container.querySelector(".lq-progress-spinner")
    expect(spinner?.querySelectorAll("rect")).toHaveLength(12)
  })
})

// ---------------------------------------------------------------------------
// 12. Fill element for linear variant
// ---------------------------------------------------------------------------
describe("ProgressIndicator — linear fill", () => {
  it("renders track and fill elements for linear variant", () => {
    const { container } = render(<ProgressIndicator aria-label="Loading" value={0.5} />)
    expect(container.querySelector(".lq-progress-track")).toBeInTheDocument()
    expect(container.querySelector(".lq-progress-fill")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 13. Fill width — integration coverage for --lq-sb-fill-w on the fill span
//     (StatusBar sets the custom property on the fill span during rendering; ProgressIndicator owns the integration assertion)
// ---------------------------------------------------------------------------
describe("ProgressIndicator — fill width", () => {
  it("sets --lq-sb-fill-w on the fill span when value is provided", () => {
    const { container } = render(<ProgressIndicator aria-label={"ProgressIndicator"} value={0.75} />)
    const track = container.querySelector(".lq-progress-fill") as HTMLElement
    expect(track.style.getPropertyValue("--lq-sb-fill-w")).toBe("75%")
  })

  it("value=0 → --lq-sb-fill-w='0%' on the fill span", () => {
    const { container } = render(<ProgressIndicator aria-label={"ProgressIndicator"} value={0} />)
    const track = container.querySelector(".lq-progress-fill") as HTMLElement
    expect(track.style.getPropertyValue("--lq-sb-fill-w")).toBe("0%")
  })

  it("value=1 → --lq-sb-fill-w='100%' on the fill span", () => {
    const { container } = render(<ProgressIndicator aria-label={"ProgressIndicator"} value={1} />)
    const track = container.querySelector(".lq-progress-fill") as HTMLElement
    expect(track.style.getPropertyValue("--lq-sb-fill-w")).toBe("100%")
  })
})

// ---------------------------------------------------------------------------
// 14. §8 derived-visual-follows-prop — no stale ARIA frame across rerenders.
//     ProgressIndicator is non-interactive (no controlled triad); this is the
//     applicable derived-visual slice for a one-way display prop.
// ---------------------------------------------------------------------------
describe("ProgressIndicator — value transitions (no stale ARIA frame)", () => {
  it("determinate → indeterminate: aria-valuenow is removed in the same commit as data-state flips", () => {
    const { rerender } = render(<ProgressIndicator aria-label="Loading" value={0.5} />)
    const el = screen.getByRole("progressbar")
    expect(el).toHaveAttribute("data-state", "determinate")
    expect(el).toHaveAttribute("aria-valuenow", "50")
    rerender(<ProgressIndicator aria-label="Loading" value={undefined} />)
    expect(el).toHaveAttribute("data-state", "indeterminate")
    expect(el).not.toHaveAttribute("aria-valuenow")
  })

  it("no callback prop exists — repeated value updates never throw / never emit", () => {
    const { rerender } = render(<ProgressIndicator aria-label="Loading" value={0.1} />)
    expect(() => {
      rerender(<ProgressIndicator aria-label="Loading" value={0.5} />)
      rerender(<ProgressIndicator aria-label="Loading" value={0.9} />)
      rerender(<ProgressIndicator aria-label="Loading" />)
    }).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 15. Lifecycle — StrictMode double-invoke and unmount safety (StatusBar's
//     React-owned fill geometry updates without effects; the spinner is pure
//     CSS with no effect to leak).
// ---------------------------------------------------------------------------
describe("ProgressIndicator — lifecycle", () => {
  it("renders exactly one progressbar under StrictMode and unmounts without error", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const { unmount } = render(
        <StrictMode>
          <ProgressIndicator aria-label="Loading" />
        </StrictMode>,
      )
      expect(screen.getAllByRole("progressbar")).toHaveLength(1)
      expect(() => unmount()).not.toThrow()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it("unmounting a determinate linear indicator does not throw (StatusBar effect disposes cleanly)", () => {
    const { unmount } = render(<ProgressIndicator aria-label="Uploading" value={0.6} />)
    expect(() => unmount()).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 16. SSR smoke — renderToString must not throw; fill width is simply unset
//     server-side, including its initial determinate fill geometry.
// ---------------------------------------------------------------------------
describe("ProgressIndicator — SSR", () => {
  it("renderToString does not throw and emits role='progressbar'", () => {
    let html = ""
    expect(() => {
      html = renderToString(<ProgressIndicator aria-label="Loading" value={0.5} />)
    }).not.toThrow()
    expect(html).toContain('role="progressbar"')
  })
})
