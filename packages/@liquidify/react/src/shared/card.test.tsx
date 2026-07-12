/**
 * Unit suite for the shared {@link Card} primitive (LQ-721).
 *
 * Card is the opaque inset row-group card shared by `Section` and `Form.Body`:
 * a `role="group"` `<div class="lq-solid lq-card …">` built on the shared
 * {@link SolidPrimitive} (which supplies the `.lq-solid` fill + radius). It
 * appends the caller's scoping class, forwards `aria-labelledby`/
 * `aria-describedby`/`ref`, and auto-inserts a hairline `<Divider>` between
 * every direct child but the first (`N` rows ⇒ `N − 1` separators).
 */
import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Card } from "./card"

afterEach(cleanup)

describe("Card", () => {
  it("renders role=group with the lq-card base class", () => {
    render(<Card>row</Card>)
    expect(screen.getByRole("group")).toHaveClass("lq-card")
  })

  it("rides the shared SolidPrimitive .lq-solid surface alongside lq-card", () => {
    render(<Card>row</Card>)
    const group = screen.getByRole("group")
    expect(group).toHaveClass("lq-solid")
    expect(group).toHaveClass("lq-card")
  })

  it("appends the caller's scoping className after lq-card, no literal 'undefined'", () => {
    render(<Card className="lq-section-card">row</Card>)
    const classes = screen.getByRole("group").className.split(/\s+/)
    expect(classes).toContain("lq-card")
    expect(classes).toContain("lq-section-card")
    expect(classes).not.toContain("undefined")
  })

  it("omits className without a literal 'undefined' when none is given", () => {
    render(<Card>row</Card>)
    expect(screen.getByRole("group").className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards aria-labelledby and aria-describedby verbatim", () => {
    render(
      <Card aria-labelledby="h1" aria-describedby="f1">
        row
      </Card>,
    )
    const group = screen.getByRole("group")
    expect(group).toHaveAttribute("aria-labelledby", "h1")
    expect(group).toHaveAttribute("aria-describedby", "f1")
  })

  it("omits both aria attributes when not supplied", () => {
    render(<Card>row</Card>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(group).not.toHaveAttribute("aria-describedby")
  })

  it("single child: zero separators", () => {
    render(
      <Card>
        <span>only</span>
      </Card>,
    )
    expect(document.querySelectorAll(".lq-card .lq-divider")).toHaveLength(0)
  })

  it("N children: N−1 separators, none above the first or below the last", () => {
    render(
      <Card>
        <span data-testid="a">a</span>
        <span data-testid="b">b</span>
        <span data-testid="c">c</span>
      </Card>,
    )
    const card = screen.getByRole("group")
    expect(document.querySelectorAll(".lq-card > .lq-divider")).toHaveLength(2)
    const kids = Array.from(card.children)
    expect(kids[0]).toHaveAttribute("data-testid", "a")
    expect(kids.at(-1)).toHaveAttribute("data-testid", "c")
  })

  it("draws separators with the shared Divider — role=separator, horizontal", () => {
    render(
      <Card>
        <span>a</span>
        <span>b</span>
      </Card>,
    )
    const sep = document.querySelector(".lq-card > .lq-divider") as HTMLElement
    expect(sep).toHaveAttribute("role", "separator")
    expect(sep).toHaveAttribute("aria-orientation", "horizontal")
  })

  it("forwards an object ref to the rendered card <div>", () => {
    const ref = createRef<HTMLElement>()
    render(<Card ref={ref}>row</Card>)
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-card")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Card
        ref={(n) => {
          node = n
        }}
      >
        row
      </Card>,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})
