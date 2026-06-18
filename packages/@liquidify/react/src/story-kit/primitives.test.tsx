/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Caption, Grid, Row, SectionCard, Stack } from "."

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

describe("SectionCard", () => {
  it("renders children in the default filled variant", () => {
    render(
      <SectionCard>
        <span>content</span>
      </SectionCard>,
    )
    expect(screen.getByText("content")).toBeInTheDocument()
  })

  it("renders children in the outline variant (transparent border-only card)", () => {
    const { container } = render(
      <SectionCard variant="outline">
        <span>outline content</span>
      </SectionCard>,
    )
    expect(screen.getByText("outline content")).toBeInTheDocument()
    // outline variant uses transparent background
    const div = container.querySelector("div") as HTMLDivElement
    expect(div.style.background).toBe("transparent")
  })
})

describe("Grid", () => {
  it("renders children in a CSS grid", () => {
    render(
      <Grid>
        <span>cell</span>
      </Grid>,
    )
    expect(screen.getByText("cell")).toBeInTheDocument()
  })

  it("applies 1fr column sizing when colSize='1fr'", () => {
    const { container } = render(
      <Grid cols={2} colSize="1fr" gap="var(--lq-space-8)">
        <span>a</span>
        <span>b</span>
      </Grid>,
    )
    const div = container.querySelector("div") as HTMLDivElement
    expect(div.style.gridTemplateColumns).toContain("1fr")
    expect(div.style.justifyContent).toBe("stretch")
  })
})
