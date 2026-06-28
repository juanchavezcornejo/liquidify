/**
 * Unit suite for the TextLabel double-wrap guard (ADR-0028).
 *
 * The contract: a `string | number` child is wrapped in a single `<Text>`
 * (applying forwarded typography); any React element / fragment is passed
 * through unchanged (never re-wrapped, so no nested `.lq-text` cascade);
 * `null` / `undefined` / `false` render nothing.
 *
 * Testing libraries: React Testing Library + jest-dom matchers + vitest.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Text } from "../components/text/text"
import { TextLabel } from "./text-label"

afterEach(cleanup)

describe("TextLabel — primitive children are wrapped", () => {
  it("wraps a string child in a single .lq-text", () => {
    render(<TextLabel>Wi-Fi</TextLabel>)
    const el = screen.getByText("Wi-Fi")
    expect(el).toHaveClass("lq-text")
    expect(document.querySelectorAll(".lq-text")).toHaveLength(1)
  })

  it("wraps a numeric child (including 0)", () => {
    render(<TextLabel>{0}</TextLabel>)
    expect(screen.getByText("0")).toHaveClass("lq-text")
  })

  it("forwards typographic props to the internal Text", () => {
    render(
      <TextLabel className="lq-stepper-label" variant="footnote" color="secondary" weight="medium">
        Label
      </TextLabel>,
    )
    const el = screen.getByText("Label")
    expect(el).toHaveClass("lq-stepper-label")
    expect(el).toHaveAttribute("data-variant", "footnote")
    expect(el).toHaveAttribute("data-color", "secondary")
    expect(el).toHaveAttribute("data-weight", "medium")
  })
})

describe("TextLabel — element children pass through unwrapped", () => {
  it("does not re-wrap a consumer-supplied <Text> (exactly one .lq-text)", () => {
    render(
      <TextLabel variant="body">
        <Text variant="title">Own typography</Text>
      </TextLabel>,
    )
    const el = screen.getByText("Own typography")
    // The consumer's variant survives; TextLabel's variant was NOT applied.
    expect(el).toHaveAttribute("data-variant", "title")
    expect(document.querySelectorAll(".lq-text")).toHaveLength(1)
  })

  it("passes a non-Text element through with no .lq-text added", () => {
    render(
      <TextLabel variant="body">
        <span data-testid="raw">raw node</span>
      </TextLabel>,
    )
    expect(screen.getByTestId("raw")).toBeInTheDocument()
    expect(document.querySelectorAll(".lq-text")).toHaveLength(0)
  })
})

describe("TextLabel — empty children render nothing", () => {
  for (const [name, child] of [
    ["null", null],
    ["undefined", undefined],
    ["false", false],
  ] as const) {
    it(`renders nothing for ${name}`, () => {
      const { container } = render(<TextLabel>{child}</TextLabel>)
      expect(container).toBeEmptyDOMElement()
      expect(document.querySelectorAll(".lq-text")).toHaveLength(0)
    })
  }
})
