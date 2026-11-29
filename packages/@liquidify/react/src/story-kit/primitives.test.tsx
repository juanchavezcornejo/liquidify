/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Block, Caption, Grid, Row, ScrollStack, Stack, StoryBlock } from "."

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

  it("outer border uses the Divider hairline token, not a raw rgba literal (A20)", () => {
    const { container } = render(
      <StoryBlock title="t" details="d">
        <span>c</span>
      </StoryBlock>,
    )
    const outer = container.firstChild as HTMLDivElement
    expect(outer.style.border).toContain("var(--lq-color-system-gray-3-default-light)")
    expect(outer.style.border).toContain("var(--lq-color-system-gray-3-default-dark)")
    expect(outer.style.border).not.toMatch(/rgba\(/)
  })

  it("separates the header from content with the shared Divider component", () => {
    const { container } = render(
      <StoryBlock title="t" details="d">
        <span>c</span>
      </StoryBlock>,
    )
    const outer = container.firstChild as HTMLDivElement
    const divider = outer.children[1] as HTMLDivElement
    expect(divider).toHaveAttribute("role", "separator")
    expect(divider.className).toContain("lq-divider")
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

it("ScrollStack contains caller-owned content and keeps its allocated region scrollable", () => {
  render(
    <ScrollStack gap="var(--lq-space-8)" pad="var(--lq-space-12)">
      <span>Scroll content</span>
    </ScrollStack>,
  )
  const stack = screen.getByText("Scroll content").parentElement
  if (!stack) throw new Error("Missing ScrollStack root")
  expect(stack.style.overflow).toBe("auto")
  expect(stack.style.flex).toBe("1 1 0%")
  expect(stack.style.minBlockSize).toBe("0px")
  expect(stack.style.padding).toBe("var(--lq-space-12)")
})
