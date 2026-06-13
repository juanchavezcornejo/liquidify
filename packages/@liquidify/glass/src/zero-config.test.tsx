import { render, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { ensureFilterHost, FILTER_HOST_SELECTOR } from "./filter-host"
import { GlassPrimitive } from "./GlassPrimitive"

/**
 * Zero-config contract (§24.4, D7): a bare glass surface — no provider at
 * all — renders correctly. The first surface auto-mounts the shared SVG
 * filter host; later surfaces (and a later `<Material>`) reuse it, so the
 * document never carries two filter graphs.
 */
describe("zero-config auto-mount (§24.4)", () => {
  it("a bare surface auto-mounts the shared filter host exactly once", async () => {
    render(<GlassPrimitive>bare</GlassPrimitive>)
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })

  it("many bare surfaces still produce exactly one host", async () => {
    render(
      <>
        <GlassPrimitive>a</GlassPrimitive>
        <GlassPrimitive>b</GlassPrimitive>
        <GlassPrimitive>c</GlassPrimitive>
      </>,
    )
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })

  it("ensureFilterHost skips mount when a host already exists in the document", () => {
    // Pre-insert a filter host synchronously (simulating a <Material>-mounted host).
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    svg.setAttribute("class", "lq-glass-filter-host")
    document.body.appendChild(svg)
    const before = document.querySelectorAll(FILTER_HOST_SELECTOR).length
    ensureFilterHost()
    // ensureFilterHost sees querySelector !== null → returns early (no new host).
    expect(document.querySelectorAll(FILTER_HOST_SELECTOR).length).toBe(before)
    svg.remove()
  })

  it("surfaces across separate React trees share one host", async () => {
    render(<GlassPrimitive>tree-a</GlassPrimitive>)
    render(<GlassPrimitive>tree-b</GlassPrimitive>)
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })
})
