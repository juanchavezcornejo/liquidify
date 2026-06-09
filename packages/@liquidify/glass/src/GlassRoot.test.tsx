import { render, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GlassRoot, useGlassContext } from "./GlassRoot"
import { filterIdFor } from "./layers/l1-svg-filter"

// The default refraction filter id GlassRoot wires as the context fallback.
const L1_FILTER_ID = filterIdFor("regular", "low")

function ContextProbe(): null {
  const ctx = useGlassContext()
  ContextProbe.seen = ctx?.filterId ?? null
  return null
}
ContextProbe.seen = null as string | null

describe("GlassRoot", () => {
  it("mounts the shared refraction filter exactly once", () => {
    const { container } = render(
      <GlassRoot>
        <span>content</span>
      </GlassRoot>,
    )
    expect(container.querySelectorAll(`filter#${L1_FILTER_ID}`)).toHaveLength(1)
  })

  it("does not mount a second filter when roots are nested", () => {
    const { container } = render(
      <GlassRoot>
        <GlassRoot>
          <GlassRoot>
            <span>deep</span>
          </GlassRoot>
        </GlassRoot>
      </GlassRoot>,
    )
    expect(container.querySelectorAll(`filter#${L1_FILTER_ID}`)).toHaveLength(1)
  })

  it("drops the duplicate host when sibling roots share one document", async () => {
    // Two independent React trees (portals / micro-frontends) each mount a
    // root into the same document; after mount, all but the first host go.
    render(
      <GlassRoot>
        <span>tree-a</span>
      </GlassRoot>,
    )
    render(
      <GlassRoot>
        <span>tree-b</span>
      </GlassRoot>,
    )
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })

  it("re-elects a host when the owning sibling root unmounts", async () => {
    const owner = render(
      <GlassRoot>
        <span>owner</span>
      </GlassRoot>,
    )
    render(
      <GlassRoot>
        <span>survivor</span>
      </GlassRoot>,
    )
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
    // Tear down the root that owned the only host (micro-frontend / route swap).
    owner.unmount()
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })

  it("renders the nested subtree's content", () => {
    const { getByText } = render(
      <GlassRoot>
        <GlassRoot>
          <span>deep</span>
        </GlassRoot>
      </GlassRoot>,
    )
    expect(getByText("deep").textContent).toBe("deep")
  })

  it("provides the shared filter id to descendants", () => {
    ContextProbe.seen = null
    render(
      <GlassRoot>
        <ContextProbe />
      </GlassRoot>,
    )
    expect(ContextProbe.seen).toBe(L1_FILTER_ID)
  })

  it("yields a null context to surfaces rendered outside any root", () => {
    ContextProbe.seen = "sentinel"
    render(<ContextProbe />)
    expect(ContextProbe.seen).toBeNull()
  })
})
