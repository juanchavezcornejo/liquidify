/**
 * Refraction Lab — background determinism contract (LQ-424).
 *
 * Every Lab background must render byte-identically across runs so the
 * Playwright snapshot baselines never wobble for reasons unrelated to
 * the glass engine. The contract forbids:
 *   - raster `<img>` (would introduce decode-order variance)
 *   - `<svg>` with random ids / inline patterns (id collisions across
 *     story switches break cross-platform snapshot stability)
 *   - randomised inline styles (any `Math.random` reference in the
 *     module source)
 *
 * These tests fail against the empty backgrounds directory and go green
 * once the five CSS-only background components ship.
 */

import { readFileSync } from "node:fs"
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import {
  CheckerBackground,
  ColorStripesBackground,
  DiagonalStripesBackground,
  GradientBackground,
  LAB_BACKGROUND_KINDS,
  type LabBackgroundKind,
  NoneBackground,
  PhotoBackground,
  TextBackground,
} from "../index"

const ENTRIES = [
  { kind: "none" as const, Component: NoneBackground, source: "../NoneBackground.tsx" },
  { kind: "checker" as const, Component: CheckerBackground, source: "../CheckerBackground.tsx" },
  { kind: "stripes" as const, Component: ColorStripesBackground, source: "../ColorStripesBackground.tsx" },
  { kind: "diagonal" as const, Component: DiagonalStripesBackground, source: "../DiagonalStripesBackground.tsx" },
  { kind: "photo" as const, Component: PhotoBackground, source: "../PhotoBackground.tsx" },
  { kind: "gradient" as const, Component: GradientBackground, source: "../GradientBackground.tsx" },
  { kind: "text" as const, Component: TextBackground, source: "../TextBackground.tsx" },
]

describe("Lab backgrounds — determinism contract", () => {
  it("exports a union of every renderable kind", () => {
    const kinds: LabBackgroundKind[] = ["none", "checker", "stripes", "diagonal", "photo", "gradient", "text"]
    expect([...LAB_BACKGROUND_KINDS].sort()).toEqual(kinds.sort())
  })

  for (const { kind, Component, source } of ENTRIES) {
    describe(kind, () => {
      it("renders without any <img> element", () => {
        const { container } = render(<Component />)
        expect(container.querySelectorAll("img")).toHaveLength(0)
      })

      it("renders without inline <svg>", () => {
        // Inline SVG with auto-generated ids would risk id collisions
        // across story-switches and across platforms; the lab is CSS-only.
        const { container } = render(<Component />)
        expect(container.querySelectorAll("svg")).toHaveLength(0)
      })

      it("never references Math.random in source", () => {
        const src = readFileSync(new URL(source, import.meta.url), "utf8")
        expect(src).not.toMatch(/Math\.random/)
      })

      it("sets a fixed inline background on the root element", () => {
        const { container } = render(<Component />)
        const root = container.firstElementChild as HTMLElement | null
        expect(root).not.toBeNull()
        // Determinism: backgrounds are owned via inline style (so the
        // story decorator can paint the host without resorting to
        // global CSS that would leak between stories).
        expect(root?.style.backgroundImage || root?.style.background).toBeTruthy()
      })
    })
  }
})
