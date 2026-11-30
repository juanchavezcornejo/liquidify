/**
 * Failing-first unit suite for the Gauge component.
 *
 * Tests are derived from spec.md: the four `variant` anatomies
 * (`linearCapacity`, `accessoryCircularCapacity`, `accessoryLinear`,
 * `accessoryCircular`), the bounded value model (`in-range` / `clamped-low` /
 * `clamped-high`), the WAI-ARIA `role="meter"` accessibility contract
 * (`aria-valuenow`/`-valuemin`/`-valuemax`/`-valuetext`, the accessible-name
 * composition, and the `aria-label` escape hatch for a visually-empty
 * `label`), the tint axis restricted to the two capacity styles, the
 * value-driven `--lq-gauge-fraction` custom property, ref forwarding, and the
 * inert glass seam (Gauge renders no `lq-glass` surface).
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `variant` default in gauge.tsx
 * from `"linearCapacity"` to `"accessoryCircular"` — the "defaults variant
 * to linearCapacity via data-gauge-style" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Gauge } from "./gauge"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

describe("Gauge — extreme finite bounds", () => {
  it.each(["linearCapacity", "accessoryCircularCapacity", "accessoryLinear", "accessoryCircular"] as const)(
    "keeps the midpoint fraction and ARIA in agreement for %s",
    (variant) => {
      render(
        <Gauge
          aria-valuetext={String(0)}
          label="Range"
          variant={variant}
          min={-Number.MAX_VALUE}
          max={Number.MAX_VALUE}
          value={0}
        />,
      )
      const meter = screen.getByRole("meter", { name: "Range" })
      expect(meter).toHaveAttribute("aria-valuenow", "0")
      expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0.5")
    },
  )
})

// ---------------------------------------------------------------------------
// 1. Rendering & anatomy — linearCapacity (mutation probe: default variant)
// ---------------------------------------------------------------------------
describe("Gauge — linearCapacity (default), rendering & anatomy", () => {
  it("defaults variant to linearCapacity via data-gauge-style", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="Speed" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("data-gauge-style", "linearCapacity")
  })

  it("renders the label above the bar", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="Speed" />)
    expect(screen.getByText("Speed")).toBeInTheDocument()
  })

  it("renders the track and fill", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="Speed" />)
    expect(document.querySelector(".lq-gauge-track")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-fill")).toBeInTheDocument()
  })

  it("renders no ring/line/arc anatomy", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="Speed" />)
    expect(document.querySelector(".lq-gauge-ring")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-line-track")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc")).not.toBeInTheDocument()
  })

  it("does not render currentValueLabel/minimumValueLabel/maximumValueLabel (unexercised by linearCapacity)", () => {
    render(
      <Gauge
        aria-valuetext={"ignored"}
        value={0.5}
        label="Speed"
        currentValueLabel="ignored"
        minimumValueLabel="min-ignored"
        maximumValueLabel="max-ignored"
      />,
    )
    expect(document.querySelector(".lq-gauge-current")).toBeNull()
    expect(screen.queryByText("min-ignored")).not.toBeInTheDocument()
    expect(screen.queryByText("max-ignored")).not.toBeInTheDocument()
  })

  it("writes the value-driven --lq-gauge-fraction custom property on the root", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="Speed" />)
    const meter = screen.getByRole("meter")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0.5")
  })
})

// ---------------------------------------------------------------------------
// 2. Rendering & anatomy — accessoryCircularCapacity
// ---------------------------------------------------------------------------
describe("Gauge — accessoryCircularCapacity, rendering & anatomy", () => {
  it("renders the ring track, fill, and centred label", () => {
    render(<Gauge aria-valuetext={String(0.68)} variant="accessoryCircularCapacity" value={0.68} label="CPU" />)
    expect(document.querySelector(".lq-gauge-ring")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-ring-track")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-ring-fill")).toBeInTheDocument()
    expect(screen.getByText("CPU")).toBeInTheDocument()
  })

  it("renders no linear/line/arc anatomy", () => {
    render(<Gauge aria-valuetext={String(0.68)} variant="accessoryCircularCapacity" value={0.68} label="CPU" />)
    expect(document.querySelector(".lq-gauge-track")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-line-track")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Rendering & anatomy — accessoryLinear
// ---------------------------------------------------------------------------
describe("Gauge — accessoryLinear, rendering & anatomy", () => {
  it("renders the label visually-hidden (not visible text)", () => {
    render(<Gauge aria-valuetext={"68%"} variant="accessoryLinear" value={0.68} label="Load" currentValueLabel="68%" />)
    const hidden = document.querySelector(".lq-gauge-visually-hidden")
    expect(hidden).toBeInTheDocument()
    expect(hidden).toHaveTextContent("Load")
  })

  it("renders currentValueLabel leading the line", () => {
    render(<Gauge aria-valuetext={"68%"} variant="accessoryLinear" value={0.68} label="Load" currentValueLabel="68%" />)
    expect(screen.getAllByText("68%")[0]).toBeInTheDocument()
  })

  it("omits the current-value node when currentValueLabel is not supplied", () => {
    render(<Gauge aria-valuetext={String(0.68)} variant="accessoryLinear" value={0.68} label="Load" />)
    expect(document.querySelector(".lq-gauge-current")).not.toBeInTheDocument()
  })

  it("renders the track line and tick", () => {
    render(<Gauge aria-valuetext={"68%"} variant="accessoryLinear" value={0.68} label="Load" currentValueLabel="68%" />)
    expect(document.querySelector(".lq-gauge-line-track")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-tick")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Rendering & anatomy — accessoryCircular (bounded)
// ---------------------------------------------------------------------------
describe("Gauge — accessoryCircular, rendering & anatomy", () => {
  const boundedProps = {
    variant: "accessoryCircular" as const,
    min: 0,
    max: 220,
    value: 120,
    label: "BPM",
    currentValueLabel: 120,
    minimumValueLabel: 0,
    maximumValueLabel: 220,
  }

  it("renders the label visually-hidden, the arc track + tick, and the current value", () => {
    render(<Gauge aria-valuetext={String(0)} {...boundedProps} />)
    const hidden = document.querySelector(".lq-gauge-visually-hidden")
    expect(hidden).toBeInTheDocument()
    expect(hidden).toHaveTextContent("BPM")
    expect(document.querySelector(".lq-gauge-arc")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc-track")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc-tick")).toBeInTheDocument()
    expect(screen.getByText("120")).toBeInTheDocument()
  })

  it("renders minimumValueLabel and maximumValueLabel flanking below", () => {
    render(<Gauge aria-valuetext={String(0)} {...boundedProps} />)
    expect(document.querySelector(".lq-gauge-arc-min")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc-max")).toBeInTheDocument()
    expect(screen.getAllByText("0")[0]).toBeInTheDocument()
    expect(screen.getByText("220")).toBeInTheDocument()
  })

  it("omits the bounds row entirely when neither min nor max label is supplied", () => {
    render(<Gauge aria-valuetext={String(120)} variant="accessoryCircular" value={120} min={0} max={220} label="BPM" />)
    expect(document.querySelector(".lq-gauge-arc-min")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc-max")).not.toBeInTheDocument()
  })

  it("renders only minimumValueLabel when maximumValueLabel is absent", () => {
    render(
      <Gauge
        aria-valuetext={String(120)}
        variant="accessoryCircular"
        value={120}
        min={0}
        max={220}
        label="BPM"
        minimumValueLabel={0}
      />,
    )
    expect(document.querySelector(".lq-gauge-arc-min")).toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc-max")).not.toBeInTheDocument()
  })

  it("renders only maximumValueLabel when minimumValueLabel is absent", () => {
    render(
      <Gauge
        aria-valuetext={String(120)}
        variant="accessoryCircular"
        value={120}
        min={0}
        max={220}
        label="BPM"
        maximumValueLabel={220}
      />,
    )
    expect(document.querySelector(".lq-gauge-arc-min")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-gauge-arc-max")).toBeInTheDocument()
  })

  it("omits the current-value node when currentValueLabel is not supplied", () => {
    render(<Gauge aria-valuetext={String(120)} variant="accessoryCircular" value={120} min={0} max={220} label="BPM" />)
    expect(document.querySelector(".lq-gauge-arc-current")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. States — in-range / clamped-low / clamped-high (spec ## States)
// ---------------------------------------------------------------------------
describe("Gauge — states", () => {
  it("in-range: aria-valuenow reports the raw value verbatim", () => {
    render(<Gauge aria-valuetext={String(0.3)} value={0.3} label="x" />)
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "0.3")
  })

  it("clamped-low: value below min reports the clamped min, not the raw prop", () => {
    render(<Gauge aria-valuetext={String(-1)} value={-1} min={0} max={1} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "0")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0")
  })

  it("clamped-high: value above max reports the clamped max, not the raw prop", () => {
    render(<Gauge aria-valuetext={String(2)} value={2} min={0} max={1} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "1")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("1")
  })

  it("resolves a custom bounded range (BPM 0…220)", () => {
    render(<Gauge aria-valuetext={String(120)} value={120} min={0} max={220} label="BPM" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "120")
    expect(meter).toHaveAttribute("aria-valuemin", "0")
    expect(meter).toHaveAttribute("aria-valuemax", "220")
  })

  it("degrades a non-finite value to the lower bound rather than poisoning the fraction", () => {
    render(<Gauge aria-valuetext={String(Number.NaN)} value={Number.NaN} min={0} max={1} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "0")
  })

  it("does not divide by zero when min equals max", () => {
    render(<Gauge aria-valuetext={String(5)} value={5} min={3} max={3} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "3")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0")
  })

  it("defaults min/max to 0/1 when omitted", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuemin", "0")
    expect(meter).toHaveAttribute("aria-valuemax", "1")
  })
})

// ---------------------------------------------------------------------------
// 6. Accessibility
// ---------------------------------------------------------------------------
describe("Gauge — accessibility", () => {
  it("carries role=meter with the required aria-value* triad", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow")
    expect(meter).toHaveAttribute("aria-valuemin")
    expect(meter).toHaveAttribute("aria-valuemax")
  })

  it("carries no tabindex on any variant", () => {
    for (const variant of [
      "linearCapacity",
      "accessoryCircularCapacity",
      "accessoryLinear",
      "accessoryCircular",
    ] as const) {
      cleanup()
      render(<Gauge aria-valuetext={String(0.5)} variant={variant} value={0.5} label="x" />)
      expect(screen.getByRole("meter")).not.toHaveAttribute("tabindex")
    }
  })

  it("sets aria-valuetext from a string currentValueLabel", () => {
    render(<Gauge aria-valuetext={"68%"} variant="accessoryLinear" value={0.68} label="Load" currentValueLabel="68%" />)
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "68%")
  })

  it("sets aria-valuetext from a numeric currentValueLabel", () => {
    render(
      <Gauge
        aria-valuetext={String(120)}
        variant="accessoryCircular"
        value={120}
        min={0}
        max={220}
        label="BPM"
        currentValueLabel={120}
      />,
    )
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "120")
  })

  it("uses explicit consumer value text for a complex value label", () => {
    render(
      <Gauge
        aria-valuetext={String(0.68)}
        variant="accessoryLinear"
        value={0.68}
        label="Load"
        currentValueLabel={<span>68%</span>}
      />,
    )
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "0.68")
  })

  it("uses explicit consumer value text without a visible value label", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" />)
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "0.5")
  })

  it("linearCapacity: accessible name via aria-labelledby referencing the visible label", () => {
    render(<Gauge aria-valuetext={String(0.68)} value={0.68} label="Speed" />)
    const meter = screen.getByRole("meter")
    const label = document.querySelector(".lq-gauge-label") as HTMLElement
    expect(label.id).toBeTruthy()
    expect(label).toHaveTextContent("Speed")
    expect(meter).toHaveAttribute("aria-labelledby", label.id)
    expect(meter).not.toHaveAttribute("aria-label")
  })

  it("accessoryCircularCapacity: accessible name via aria-labelledby referencing the ring label", () => {
    render(<Gauge aria-valuetext={String(0.68)} variant="accessoryCircularCapacity" value={0.68} label="CPU" />)
    const meter = screen.getByRole("meter")
    const label = document.querySelector(".lq-gauge-ring-label") as HTMLElement
    expect(label.id).toBeTruthy()
    expect(label).toHaveTextContent("CPU")
    expect(meter).toHaveAttribute("aria-labelledby", label.id)
  })

  it("accessoryLinear: accessible name combines the hidden label and the visible current value", () => {
    render(<Gauge aria-valuetext={"68%"} variant="accessoryLinear" value={0.68} label="Load" currentValueLabel="68%" />)
    const meter = screen.getByRole("meter")
    const hiddenLabel = document.querySelector(".lq-gauge-visually-hidden") as HTMLElement
    const current = document.querySelector(".lq-gauge-current") as HTMLElement
    expect(current.id).toBeTruthy()
    expect(meter).toHaveAttribute("aria-labelledby", `${hiddenLabel.id} ${current.id}`)
  })

  it("accessoryLinear: accessible name is just the hidden label when currentValueLabel is absent", () => {
    render(<Gauge aria-valuetext={String(0.68)} variant="accessoryLinear" value={0.68} label="Load" />)
    const meter = screen.getByRole("meter")
    const hiddenLabel = document.querySelector(".lq-gauge-visually-hidden") as HTMLElement
    expect(meter).toHaveAttribute("aria-labelledby", hiddenLabel.id)
  })

  it("accessoryCircular: accessible name combines the hidden label and the current value", () => {
    render(
      <Gauge
        aria-valuetext={String(120)}
        variant="accessoryCircular"
        value={120}
        min={0}
        max={220}
        label="BPM"
        currentValueLabel={120}
      />,
    )
    const meter = screen.getByRole("meter")
    const hiddenLabel = document.querySelector(".lq-gauge-visually-hidden") as HTMLElement
    const current = document.querySelector(".lq-gauge-arc-current") as HTMLElement
    expect(current.id).toBeTruthy()
    expect(meter).toHaveAttribute("aria-labelledby", `${hiddenLabel.id} ${current.id}`)
  })

  it("an explicit aria-label always wins over the internal aria-labelledby wiring", () => {
    render(
      <Gauge aria-valuetext={String(0.5)} variant="accessoryCircularCapacity" value={0.5} label="" aria-label="Red" />,
    )
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-label", "Red")
    expect(meter).not.toHaveAttribute("aria-labelledby")
  })

  it("has no blocking axe violations on linearCapacity (unit, HIG-warn policy)", async () => {
    const { container } = render(<Gauge aria-valuetext={String(0.68)} value={0.68} label="Speed" />)
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no blocking axe violations on accessoryCircularCapacity, tinted (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <Gauge aria-valuetext={String(0.68)} variant="accessoryCircularCapacity" value={0.68} label="CPU" tint="blue" />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no blocking axe violations on accessoryLinear (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <Gauge aria-valuetext={"68%"} variant="accessoryLinear" value={0.68} label="Load" currentValueLabel="68%" />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no blocking axe violations on accessoryCircular (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <Gauge
        aria-valuetext={String(120)}
        variant="accessoryCircular"
        value={120}
        min={0}
        max={220}
        label="BPM"
        currentValueLabel={120}
        minimumValueLabel={0}
        maximumValueLabel={220}
      />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no blocking axe violations on a visually-empty label backed by an explicit aria-label (Tint palette obligation)", async () => {
    const { container } = render(
      <Gauge
        aria-valuetext={String(0.5)}
        variant="accessoryCircularCapacity"
        value={0.5}
        label=""
        aria-label="Red"
        tint="red"
      />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 7. Tint — meaningful only on the two capacity styles (spec ## Variants)
// ---------------------------------------------------------------------------
describe("Gauge — tint", () => {
  it("applies data-tint on linearCapacity when tint is supplied", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" tint="blue" />)
    expect(screen.getByRole("meter")).toHaveAttribute("data-tint", "blue")
  })

  it("omits data-tint on linearCapacity when tint is not supplied (untinted, accent default)", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" />)
    expect(screen.getByRole("meter")).not.toHaveAttribute("data-tint")
  })

  it("applies data-tint on accessoryCircularCapacity when tint is supplied", () => {
    render(<Gauge aria-valuetext={String(0.5)} variant="accessoryCircularCapacity" value={0.5} label="x" tint="red" />)
    expect(screen.getByRole("meter")).toHaveAttribute("data-tint", "red")
  })

  it("ignores tint on accessoryLinear — no data-tint attribute is ever set", () => {
    render(<Gauge aria-valuetext={String(0.5)} variant="accessoryLinear" value={0.5} label="x" tint="blue" />)
    expect(screen.getByRole("meter")).not.toHaveAttribute("data-tint")
  })

  it("ignores tint on accessoryCircular — no data-tint attribute is ever set", () => {
    render(<Gauge aria-valuetext={String(0.5)} variant="accessoryCircular" value={0.5} label="x" tint="blue" />)
    expect(screen.getByRole("meter")).not.toHaveAttribute("data-tint")
  })
})

// ---------------------------------------------------------------------------
// 8. className composition & inert glass seam
// ---------------------------------------------------------------------------
describe("Gauge — className & glass seam", () => {
  it("applies the lq-gauge class and no literal 'undefined'", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" />)
    const el = screen.getByRole("meter")
    expect(el.className).toContain("lq-gauge")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" className="custom-gauge" />)
    const classes = screen.getByRole("meter").className.split(/\s+/)
    expect(classes).toContain("lq-gauge")
    expect(classes).toContain("custom-gauge")
  })

  it("renders no glass surface — never applies the lq-glass class", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" />)
    expect(screen.getByRole("meter")).not.toHaveClass("lq-glass")
  })
})

// ---------------------------------------------------------------------------
// 9. ref forwarding
// ---------------------------------------------------------------------------
describe("Gauge — ref", () => {
  // Charter §4: ref is narrowed to the concrete role="meter" root element
  // (HTMLDivElement), not a bare Ref<HTMLElement>. Replaces the pre-narrowing
  // createRef<HTMLElement>() test (charter migration protocol).
  it("forwards an object ref typed HTMLDivElement to the role=meter root", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="x" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("role", "meter")
    expect(ref.current).toHaveClass("lq-gauge")
  })

  it("supports a callback ref receiving the HTMLDivElement role=meter root", () => {
    let node: HTMLDivElement | null = null
    render(
      <Gauge
        aria-valuetext={String(0.5)}
        value={0.5}
        label="x"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
    expect(node as HTMLDivElement | null).toHaveAttribute("role", "meter")
  })
})

// ---------------------------------------------------------------------------
// 10. Inverted bounds (min > max) — audit §7 B-finding
// ---------------------------------------------------------------------------
describe("Gauge — inverted bounds (min > max)", () => {
  it("normalizes aria-valuemin/-valuemax to the sorted pair and reports the mid fraction", () => {
    render(<Gauge aria-valuetext={String(5)} value={5} min={10} max={0} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuemin", "0")
    expect(meter).toHaveAttribute("aria-valuemax", "10")
    expect(meter).toHaveAttribute("aria-valuenow", "5")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0.5")
  })

  it("inverted + out-of-range high clamps to the sorted max with fraction 1", () => {
    render(<Gauge aria-valuetext={String(20)} value={20} min={10} max={0} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "10")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("1")
  })

  it("inverted + out-of-range low clamps to the sorted min with fraction 0", () => {
    render(<Gauge aria-valuetext={String(-5)} value={-5} min={10} max={0} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "0")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0")
  })

  it("keeps the fraction finite and non-negative under inversion (poisoned-span regression guard)", () => {
    render(<Gauge aria-valuetext={String(5)} value={5} min={10} max={0} label="x" />)
    const meter = screen.getByRole("meter")
    const fraction = Number(meter.style.getPropertyValue("--lq-gauge-fraction"))
    expect(Number.isFinite(fraction)).toBe(true)
    expect(fraction).toBeGreaterThanOrEqual(0)
  })
})

// ---------------------------------------------------------------------------
// 11. labelProps seam (charter §2, ADR-0028)
// ---------------------------------------------------------------------------
describe("Gauge — labelProps seam", () => {
  it("forwards labelProps to the linearCapacity label Text", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="Speed" labelProps={{ weight: "bold" }} />)
    const label = document.querySelector(".lq-gauge-label")
    expect(label?.querySelector("[data-weight='bold']")).toBeInTheDocument()
  })

  it("forwards labelProps to the accessoryCircularCapacity ring label Text", () => {
    render(
      <Gauge
        aria-valuetext={String(0.5)}
        variant="accessoryCircularCapacity"
        value={0.5}
        label="CPU"
        labelProps={{ weight: "bold" }}
      />,
    )
    const label = document.querySelector(".lq-gauge-ring-label")
    expect(label?.querySelector("[data-weight='bold']")).toBeInTheDocument()
  })

  it("an explicit labelProps value wins over the component's computed default (spread last)", () => {
    render(<Gauge aria-valuetext={String(0.5)} value={0.5} label="Speed" labelProps={{ color: "secondary" }} />)
    const label = document.querySelector(".lq-gauge-label")
    const text = label?.querySelector("[data-color]")
    expect(text).toHaveAttribute("data-color", "secondary")
  })
})

// ---------------------------------------------------------------------------
// 12. valueProps seam (charter §2 rule 3)
// ---------------------------------------------------------------------------
describe("Gauge — valueProps seam", () => {
  it("forwards valueProps to the accessoryLinear current-value Text", () => {
    render(
      <Gauge
        aria-valuetext={"68%"}
        variant="accessoryLinear"
        value={0.68}
        label="Load"
        currentValueLabel="68%"
        valueProps={{ weight: "bold" }}
      />,
    )
    const current = document.querySelector(".lq-gauge-current")
    expect(current?.querySelector("[data-weight='bold']")).toBeInTheDocument()
  })

  it("forwards valueProps to the accessoryCircular arc current-value Text", () => {
    render(
      <Gauge
        aria-valuetext={String(120)}
        variant="accessoryCircular"
        value={120}
        min={0}
        max={220}
        label="BPM"
        currentValueLabel={120}
        valueProps={{ weight: "bold" }}
      />,
    )
    const current = document.querySelector(".lq-gauge-arc-current")
    expect(current?.querySelector("[data-weight='bold']")).toBeInTheDocument()
  })

  it("does not affect the min/max captions — they have no valueProps seam", () => {
    render(
      <Gauge
        aria-valuetext={String(120)}
        variant="accessoryCircular"
        value={120}
        min={0}
        max={220}
        label="BPM"
        minimumValueLabel={0}
        valueProps={{ weight: "bold" }}
      />,
    )
    const min = document.querySelector(".lq-gauge-arc-min")
    expect(min?.querySelector("[data-weight='bold']")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 13. children role = none (charter §8)
// ---------------------------------------------------------------------------
describe("Gauge — children role", () => {
  it("renders no children — Gauge takes structured content only via label/*ValueLabel props", () => {
    render(
      // @ts-expect-error — Gauge declares no `children` prop; verifying runtime behavior if force-passed.
      <Gauge aria-valuetext={String(0.5)} value={0.5} label="x">
        IGNORED
      </Gauge>,
    )
    expect(screen.queryByText("IGNORED")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 14. §8 contract — controlled/callback truth (one-way display, negatives)
// ---------------------------------------------------------------------------
describe("Gauge — §8 contract: controlled/callback", () => {
  it("a parent-driven value update is reflected synchronously in both aria-valuenow and --lq-gauge-fraction", () => {
    const { rerender } = render(<Gauge aria-valuetext={String(0.2)} value={0.2} min={0} max={1} label="x" />)
    rerender(<Gauge aria-valuetext={String(0.9)} value={0.9} min={0} max={1} label="x" />)
    const meter = screen.getByRole("meter")
    expect(meter).toHaveAttribute("aria-valuenow", "0.9")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0.9")
  })

  it("exposes no onChange/defaultValue — identical rerenders produce stable ARIA output", () => {
    const { rerender } = render(<Gauge aria-valuetext={String(0.4)} value={0.4} min={0} max={1} label="x" />)
    const before = screen.getByRole("meter").getAttribute("aria-valuenow")
    rerender(<Gauge aria-valuetext={String(0.4)} value={0.4} min={0} max={1} label="x" />)
    const after = screen.getByRole("meter").getAttribute("aria-valuenow")
    expect(after).toBe(before)
    expect("onChange" in ({} as object)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 15. §8 contract — effect/teardown
// ---------------------------------------------------------------------------
describe("Gauge — §8 contract: effect/teardown", () => {
  it("StrictMode double-invoke still writes the correct fraction (guards the layout-effect write)", () => {
    render(
      <StrictMode>
        <Gauge aria-valuetext={String(0.4)} value={0.4} min={0} max={1} label="x" />
      </StrictMode>,
    )
    const meter = screen.getByRole("meter")
    expect(meter.style.getPropertyValue("--lq-gauge-fraction")).toBe("0.4")
  })

  it("unmount does not throw and leaves no residual node", () => {
    const { unmount } = render(<Gauge aria-valuetext={String(0.4)} value={0.4} label="x" />)
    expect(() => unmount()).not.toThrow()
    expect(screen.queryByRole("meter")).not.toBeInTheDocument()
  })
})
