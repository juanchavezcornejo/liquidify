/**
 * RG-151 · ProgressIndicator must never render aria-valuenow="NaN" · LQ-70A
 *
 * Originating defect: assessment L151 — `value={NaN}` produced
 * `aria-valuenow="NaN"` (same class as L66 in a different, consumer-facing
 * component). Fixed in LQ-70A (a non-finite value degrades to the indeterminate
 * spinner with no aria-valuenow). Asserts aria-valuenow is absent or finite,
 * never "NaN".
 */
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { ProgressIndicator } from "../../packages/@liquidify/react/src/components/progress-indicator/progress-indicator"

describe("RG-151 · ProgressIndicator NaN aria-valuenow (L151)", () => {
  it("degrades a NaN value to indeterminate, never aria-valuenow=NaN", () => {
    render(<ProgressIndicator aria-label="Loading" value={Number.NaN} />)
    const now = screen.getByRole("progressbar").getAttribute("aria-valuenow")
    expect(now).not.toBe("NaN")
    expect(now === null || Number.isFinite(Number(now))).toBe(true)
  })
})
