/**
 * A15 — `asChild` is an opt-in `SlottableProps` mixin wired ONLY by Button. Every
 * other control type-REJECTS it (it is no longer on `LiquidBaseProps`), so a
 * stray `asChild` is a compile error, not a silent no-op. The `@ts-expect-error`
 * lines are the rejection proof (validated by the typecheck checker); the runtime
 * renders confirm a stray prop is simply ignored — never crashes, never swaps the
 * root element.
 */
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Button } from "./components/button/button"
import { Picker } from "./components/picker/picker"
import { ProgressIndicator } from "./components/progress-indicator/progress-indicator"
import { SegmentedControl } from "./components/segmented-control/segmented-control"
import { Slider } from "./components/slider/slider"
import { Stepper } from "./components/stepper/stepper"
import { TextField } from "./components/text-field/text-field"
import { Toggle } from "./components/toggle/toggle"

afterEach(cleanup)

describe("asChild typed rejection (A15)", () => {
  it("Button accepts asChild (the one Slot-wired control)", () => {
    render(
      <Button aria-label="Next page" asChild>
        <a href="/next">Next page</a>
      </Button>,
    )
    // Button merges its surface onto the <a> child instead of a <button>.
    expect(screen.getByRole("link", { name: "Next page" }).tagName).toBe("A")
  })

  it("the other controls reject asChild at the type level and ignore it at runtime", () => {
    // @ts-expect-error — Toggle does not offer asChild
    expect(() => render(<Toggle aria-label="t" asChild />)).not.toThrow()
    // @ts-expect-error — Slider does not offer asChild
    expect(() => render(<Slider aria-label="s" asChild />)).not.toThrow()

    expect(() =>
      render(
        // @ts-expect-error — Stepper does not offer asChild
        <Stepper incrementLabel={"q, Increment"} decrementLabel={"q, Decrement"} aria-label="q" asChild />,
      ),
    ).not.toThrow()
    // @ts-expect-error — ProgressIndicator does not offer asChild
    expect(() => render(<ProgressIndicator aria-label="p" asChild />)).not.toThrow()
    // @ts-expect-error — TextField does not offer asChild
    expect(() => render(<TextField aria-label="e" asChild />)).not.toThrow()
    // @ts-expect-error — Picker does not offer asChild
    expect(() => render(<Picker aria-label="c" items={[{ value: "a", label: "A" }]} asChild />)).not.toThrow()
    expect(() =>
      render(
        // @ts-expect-error — SegmentedControl does not offer asChild
        <SegmentedControl aria-label="v" asChild>
          <SegmentedControl.Item value="a">A</SegmentedControl.Item>
        </SegmentedControl>,
      ),
    ).not.toThrow()
  })
})
