/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Caption, Row, Stack } from "."

afterEach(cleanup)

describe("story-kit layout primitives", () => {
  it("Stack renders its children", () => {
    render(
      <Stack>
        <button type="button">a</button>
      </Stack>,
    )
    expect(screen.getByRole("button", { name: "a" })).toBeInTheDocument()
  })

  it("Row renders its children", () => {
    render(
      <Row>
        <button type="button">b</button>
      </Row>,
    )
    expect(screen.getByRole("button", { name: "b" })).toBeInTheDocument()
  })
})

describe("Caption", () => {
  it("renders the description text", () => {
    render(<Caption>Hello caption</Caption>)
    expect(screen.getByText("Hello caption")).toBeInTheDocument()
  })

  it("flips with the theme — colour is a light-dark() label-secondary pair, not a literal", () => {
    const { container } = render(<Caption>x</Caption>)
    const p = container.querySelector("p") as HTMLParagraphElement
    const color = p.style.color
    // jsdom keeps the raw inline value; assert it is the theme-aware token pair.
    expect(color).toContain("light-dark")
    expect(color).toContain("--lq-color-label-secondary-light")
    expect(color).toContain("--lq-color-label-secondary-dark")
  })
})
