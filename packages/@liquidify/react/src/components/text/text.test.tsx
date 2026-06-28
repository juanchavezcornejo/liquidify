/**
 * Failing-first unit suite for the Text component.
 *
 * Tests are derived from spec.md: the SwiftUI `Font.TextStyle` `variant` ramp,
 * the `Font.Weight` `weight` axis, the `primary`/`secondary`/`tinted` colour
 * states, polymorphic `as`, `italic`, ref forwarding, and the inert glass seam
 * (Text participates in the engine lifecycle but renders no `lq-glass` surface).
 * Every test is RED against the scaffold stub; the implementation makes them
 * green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `variant = "body"` default arg in
 * text.tsx to `"caption"` — the "defaults variant to body" test goes red.
 * Verified red, then reverted; probe trailer recorded on the test commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "./text"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Rendering + polymorphic element (`as`)
// ---------------------------------------------------------------------------
describe("Text — rendering & element", () => {
  it("renders a <span> carrying the lq-text class by default", () => {
    render(<Text>Hello</Text>)
    const el = screen.getByText("Hello")
    expect(el.tagName).toBe("SPAN")
    expect(el).toHaveClass("lq-text")
  })

  it("renders children verbatim", () => {
    render(<Text>Quick brown fox</Text>)
    expect(screen.getByText("Quick brown fox")).toBeInTheDocument()
  })

  it("renders as a <p> when as='p'", () => {
    render(<Text as="p">Paragraph</Text>)
    expect(screen.getByText("Paragraph").tagName).toBe("P")
  })

  it("renders as a <strong> when as='strong'", () => {
    render(<Text as="strong">Bold semantics</Text>)
    expect(screen.getByText("Bold semantics").tagName).toBe("STRONG")
  })
})

// ---------------------------------------------------------------------------
// 2. Variant — the SwiftUI Font.TextStyle ramp (mutation probe: default = body)
// ---------------------------------------------------------------------------
describe("Text — variant", () => {
  it("defaults variant to body via data-variant", () => {
    render(<Text>Body</Text>)
    expect(screen.getByText("Body")).toHaveAttribute("data-variant", "body")
  })

  const variants = [
    "largeTitle",
    "title",
    "title2",
    "title3",
    "headline",
    "subheadline",
    "callout",
    "footnote",
    "caption",
    "caption2",
  ] as const
  for (const variant of variants) {
    it(`variant="${variant}" sets data-variant="${variant}"`, () => {
      render(<Text variant={variant}>{variant}</Text>)
      expect(screen.getByText(variant)).toHaveAttribute("data-variant", variant)
    })
  }
})

// ---------------------------------------------------------------------------
// 3. States (spec ## States): default, secondary, tinted
// ---------------------------------------------------------------------------
describe("Text — colour states", () => {
  it("default: data-color='primary' and no data-tint", () => {
    render(<Text>Primary</Text>)
    const el = screen.getByText("Primary")
    expect(el).toHaveAttribute("data-color", "primary")
    expect(el).not.toHaveAttribute("data-tint")
  })

  it("secondary: color='secondary' sets data-color='secondary'", () => {
    render(<Text color="secondary">Secondary</Text>)
    expect(screen.getByText("Secondary")).toHaveAttribute("data-color", "secondary")
  })

  it("tinted: tint sets data-tint and omits data-color (tint overrides colour)", () => {
    render(
      <Text tint="blue" color="secondary">
        Tinted
      </Text>,
    )
    const el = screen.getByText("Tinted")
    expect(el).toHaveAttribute("data-tint", "blue")
    expect(el).not.toHaveAttribute("data-color")
  })

  it("tertiary: color='tertiary' sets data-color='tertiary'", () => {
    render(<Text color="tertiary">Tertiary</Text>)
    expect(screen.getByText("Tertiary")).toHaveAttribute("data-color", "tertiary")
  })

  it("quaternary: color='quaternary' sets data-color='quaternary'", () => {
    render(<Text color="quaternary">Quaternary</Text>)
    expect(screen.getByText("Quaternary")).toHaveAttribute("data-color", "quaternary")
  })

  it("inherit: color='inherit' sets data-color='inherit' (host colour seam, ADR-0028)", () => {
    render(<Text color="inherit">Inherited</Text>)
    expect(screen.getByText("Inherited")).toHaveAttribute("data-color", "inherit")
  })
})

// ---------------------------------------------------------------------------
// 4. Weight — Font.Weight axis
// ---------------------------------------------------------------------------
describe("Text — weight", () => {
  it("omits data-weight when no weight is set (variant's baked weight applies)", () => {
    render(<Text>Default weight</Text>)
    expect(screen.getByText("Default weight")).not.toHaveAttribute("data-weight")
  })

  const weights = ["ultraLight", "light", "regular", "medium", "semibold", "bold", "heavy", "black"] as const
  for (const weight of weights) {
    it(`weight="${weight}" sets data-weight="${weight}"`, () => {
      render(<Text weight={weight}>{weight}</Text>)
      expect(screen.getByText(weight)).toHaveAttribute("data-weight", weight)
    })
  }
})

// ---------------------------------------------------------------------------
// 5. Italic
// ---------------------------------------------------------------------------
describe("Text — italic", () => {
  it("omits data-italic by default", () => {
    render(<Text>Roman</Text>)
    expect(screen.getByText("Roman")).not.toHaveAttribute("data-italic")
  })

  it("sets data-italic when italic", () => {
    render(<Text italic>Italic</Text>)
    expect(screen.getByText("Italic")).toHaveAttribute("data-italic")
  })
})

// ---------------------------------------------------------------------------
// 6. className composition + inert glass seam
// ---------------------------------------------------------------------------
describe("Text — className & glass seam", () => {
  it("applies the lq-text class and no literal 'undefined'", () => {
    render(<Text>x</Text>)
    const el = screen.getByText("x")
    expect(el.className).toContain("lq-text")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<Text className="custom-x">x</Text>)
    const classes = screen.getByText("x").className.split(/\s+/)
    expect(classes).toContain("lq-text")
    expect(classes).toContain("custom-x")
  })

  it("renders plain type — does NOT apply the lq-glass surface class", () => {
    // The glass seam (D3) participates in the engine lifecycle but Text never
    // applies a glass surface, so no backdrop-filter ever renders behind text.
    render(<Text>x</Text>)
    expect(screen.getByText("x")).not.toHaveClass("lq-glass")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<Text as="p">Readable paragraph text.</Text>)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// New axes: lineHeight (leading), tracking, transform, wrap
// ---------------------------------------------------------------------------
describe("Text — lineHeight (leading)", () => {
  it("omits data-leading by default (inherits the variant's baked leading)", () => {
    render(<Text>x</Text>)
    expect(screen.getByText("x")).not.toHaveAttribute("data-leading")
  })

  const leadings = ["tight", "standard", "relaxed", "loose"] as const
  for (const lineHeight of leadings) {
    it(`lineHeight="${lineHeight}" sets data-leading="${lineHeight}"`, () => {
      render(<Text lineHeight={lineHeight}>{lineHeight}</Text>)
      expect(screen.getByText(lineHeight)).toHaveAttribute("data-leading", lineHeight)
    })
  }
})

describe("Text — tracking (letter-spacing)", () => {
  it("omits data-tracking by default (inherits the variant's baked tracking)", () => {
    render(<Text>x</Text>)
    expect(screen.getByText("x")).not.toHaveAttribute("data-tracking")
  })

  const trackings = ["tight", "standard", "wide"] as const
  for (const tracking of trackings) {
    it(`tracking="${tracking}" sets data-tracking="${tracking}"`, () => {
      render(<Text tracking={tracking}>{tracking}</Text>)
      expect(screen.getByText(tracking)).toHaveAttribute("data-tracking", tracking)
    })
  }
})

describe("Text — transform", () => {
  it("omits data-transform by default", () => {
    render(<Text>x</Text>)
    expect(screen.getByText("x")).not.toHaveAttribute("data-transform")
  })

  const transforms = ["uppercase", "lowercase", "capitalize"] as const
  for (const transform of transforms) {
    it(`transform="${transform}" sets data-transform="${transform}"`, () => {
      render(<Text transform={transform}>{transform}</Text>)
      expect(screen.getByText(transform)).toHaveAttribute("data-transform", transform)
    })
  }
})

describe("Text — wrap", () => {
  it("omits data-wrap by default", () => {
    render(<Text>x</Text>)
    expect(screen.getByText("x")).not.toHaveAttribute("data-wrap")
  })

  const wraps = ["nowrap", "balance", "pretty", "breakWord"] as const
  for (const wrap of wraps) {
    it(`wrap="${wrap}" sets data-wrap="${wrap}"`, () => {
      render(<Text wrap={wrap}>{wrap}</Text>)
      expect(screen.getByText(wrap)).toHaveAttribute("data-wrap", wrap)
    })
  }
})

// ---------------------------------------------------------------------------
// 7. ref forwarding
// ---------------------------------------------------------------------------
describe("Text — ref", () => {
  it("forwards a ref to the rendered element", () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Text ref={ref}>x</Text>)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Text
        ref={(n) => {
          node = n
        }}
      >
        x
      </Text>,
    )
    expect(node).toBeInstanceOf(HTMLSpanElement)
  })
})
