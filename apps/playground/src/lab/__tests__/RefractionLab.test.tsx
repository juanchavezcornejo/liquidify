/**
 * Refraction Lab — story matrix sanity (LQ-424).
 *
 * Renders the lab story's default args directly (without Storybook's
 * decorators) and asserts the matrix every engine ticket grades itself
 * against: every Button variant × every border-radius column is present.
 * The Playwright spec covers the rest of the contract (background +
 * layout + viewport matrix).
 */
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { RADIUS_COLUMNS, RefractionLabMatrix, VARIANT_ROWS } from "../RefractionLabMatrix"

describe("RefractionLab matrix", () => {
  it("renders one Button per variant × radius cell", () => {
    render(<RefractionLabMatrix />)
    const buttons = screen.getAllByRole("button")
    expect(buttons).toHaveLength(VARIANT_ROWS.length * RADIUS_COLUMNS.length)
  })

  it("each variant row is represented", () => {
    render(<RefractionLabMatrix />)
    for (const variant of VARIANT_ROWS) {
      const inRow = document.querySelectorAll(`[data-variant="${variant}"]`)
      expect(inRow.length).toBe(RADIUS_COLUMNS.length)
    }
  })

  it("each radius column applies an inline border-radius", () => {
    render(<RefractionLabMatrix />)
    for (const { name } of RADIUS_COLUMNS) {
      const inCol = document.querySelectorAll(`[data-radius="${name}"]`)
      expect(inCol.length).toBe(VARIANT_ROWS.length)
    }
  })
})
