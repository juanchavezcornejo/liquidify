/**
 * RG-066 · Slider must never render aria-valuenow="NaN" · LQ-70A
 *
 * Originating defect: assessment L66 — a NaN `value` (or a NaN `step` bypassing
 * the continuous-mode `step<=0` guard) poisoned clamp/quantise and Slider
 * rendered `aria-valuenow="NaN"`, an SR-observable a11y defect. Fixed in LQ-70A
 * (finite-coerce the numeric props). This asserts the rendered aria-valuenow is
 * always a finite number, never "NaN".
 */
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { Slider } from "../../packages/@liquidify/react/src/components/slider/slider"

describe("RG-066 · Slider NaN aria-valuenow (L66)", () => {
  it("never exposes aria-valuenow=NaN for a NaN value", () => {
    render(<Slider aria-label="Volume" value={Number.NaN} />)
    const now = screen.getByRole("slider").getAttribute("aria-valuenow")
    expect(now).not.toBe("NaN")
    expect(Number.isFinite(Number(now))).toBe(true)
  })

  it("never exposes aria-valuenow=NaN for a NaN step", () => {
    render(<Slider aria-label="Volume" value={0.5} step={Number.NaN} />)
    const now = screen.getByRole("slider").getAttribute("aria-valuenow")
    expect(now).not.toBe("NaN")
    expect(Number.isFinite(Number(now))).toBe(true)
  })
})
