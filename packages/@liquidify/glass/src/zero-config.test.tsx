import { render, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ensureFilterHost as EnsureFilterHost } from "./filter-host"
import type { GlassPrimitive as GlassPrimitiveComponent } from "./GlassPrimitive"

/**
 * Zero-config contract (§06, D7): a bare glass surface — no provider at
 * all — renders correctly. The first surface auto-mounts the shared SVG
 * filter host; later surfaces (and a later `<Material>`) reuse it, so the
 * document never carries two filter graphs.
 *
 * `ensureFilterHost` (`./filter-host`) tracks its own "already scheduled"
 * state in a module-level `WeakSet<Document>`. jsdom keeps one `document`
 * for the whole test file, so without a reset that `WeakSet` — and any
 * host DOM `ensureFilterHost` mounted outside React (via `createRoot`,
 * untouched by RTL's `cleanup()`) — leaks across tests: later tests would
 * see a host that already exists from an earlier test and never actually
 * exercise the dedup query path fresh. Reset the module registry and the
 * document body before every test so each one genuinely starts from zero
 * hosts and an unscheduled document.
 */
let ensureFilterHost: typeof EnsureFilterHost
let GlassPrimitive: typeof GlassPrimitiveComponent

beforeEach(async () => {
  vi.resetModules()
  document.body.innerHTML = ""
  ;({ ensureFilterHost } = await import("./filter-host"))
  ;({ GlassPrimitive } = await import("./GlassPrimitive"))
})

describe("zero-config auto-mount (§06)", () => {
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
    ensureFilterHost()
    // The mounting createRoot().render() is async, but appending the
    // `data-lq-glass-host-container` div happens synchronously right before
    // it (filter-host.tsx:48-50) — so this assertion fails immediately if
    // the querySelector dedup short-circuit is deleted, without needing to
    // wait for a commit.
    expect(document.querySelector("[data-lq-glass-host-container]")).toBeNull()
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
