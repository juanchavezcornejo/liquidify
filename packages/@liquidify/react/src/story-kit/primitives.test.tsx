/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Block, Caption, Grid, Panel, Row, Stack, StoryBlock } from "."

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

  it("Stack applies align prop as alignItems", () => {
    const { container } = render(
      <Stack align="center">
        <span>x</span>
      </Stack>,
    )
    const div = container.querySelector("div") as HTMLDivElement
    expect(div.style.alignItems).toBe("center")
  })

  it("Stack omits alignItems when align is not set", () => {
    const { container } = render(
      <Stack>
        <span>x</span>
      </Stack>,
    )
    const div = container.querySelector("div") as HTMLDivElement
    expect(div.style.alignItems).toBe("")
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

describe("StoryBlock", () => {
  it("renders title, details, and children", () => {
    render(
      <StoryBlock title="Styles" details="Shows all styles.">
        <button type="button">demo</button>
      </StoryBlock>,
    )
    expect(screen.getByText("Styles")).toBeInTheDocument()
    expect(screen.getByText("Shows all styles.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "demo" })).toBeInTheDocument()
  })

  it("borders use the separator token, not a raw rgba literal (A20)", () => {
    const { container } = render(
      <StoryBlock title="t" details="d">
        <span>c</span>
      </StoryBlock>,
    )
    const outer = container.firstChild as HTMLDivElement
    expect(outer.style.border).toContain("var(--lq-color-separator)")
    expect(outer.style.border).not.toMatch(/rgba\(/)
    const divider = outer.children[1] as HTMLDivElement
    expect(divider.style.borderTop).toContain("var(--lq-color-separator)")
    expect(divider.style.borderTop).not.toMatch(/rgba\(/)
  })
})

describe("Block", () => {
  it("fills its parent width by default", () => {
    const { container } = render(
      <Block>
        <span>x</span>
      </Block>,
    )
    const div = container.querySelector("div") as HTMLDivElement
    expect(div.style.width).toBe("100%")
    expect(screen.getByText("x")).toBeInTheDocument()
  })

  it("applies an explicit width, padding, and --lq-* vars", () => {
    const { container } = render(
      <Block
        width="calc(var(--lq-space-56) * 5)"
        pad="var(--lq-space-24)"
        vars={{ "--lq-picker-wheel-h": "calc(var(--lq-space-56) * 7)" }}
      >
        <span>y</span>
      </Block>,
    )
    const div = container.querySelector("div") as HTMLDivElement
    expect(div.style.width).toContain("calc(")
    expect(div.style.padding).toContain("var(--lq-space-24)")
    expect(div.style.getPropertyValue("--lq-picker-wheel-h")).toContain("calc(")
  })
})

describe("Panel", () => {
  it("fills with the named system-hue gradient and centres its child", () => {
    const { container } = render(<Panel tint="blue">content</Panel>)
    const div = container.querySelector("div") as HTMLDivElement
    expect(div.style.background).toContain("linear-gradient(135deg,")
    expect(div.style.background).toContain("--lq-color-system-blue-default-light")
    expect(div.style.background).toContain("--lq-color-system-blue-default-dark")
    expect(screen.getByText("content")).toBeInTheDocument()
  })
})
