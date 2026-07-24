import { render, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { FILTER_HOST_SELECTOR } from "./filter-host"
import { Material } from "./Material"

/**
 * Sibling-provider dedup/self-heal (Material.tsx:82) — the riskiest logic
 * in the file, previously shipped with zero coverage. Two `<Material>`
 * providers mounted in separate React trees (micro-frontends / portals
 * sharing one `document` but not one context) each SSR-mount their own
 * host on first paint; the effect's `reconcile()` then dedups to the
 * first-in-document survivor. A `MutationObserver` keeps that invariant
 * live: if the owning provider later unmounts, a surviving provider
 * re-mounts the host so surfaces never reference an absent filter graph.
 */
describe("<Material> sibling-provider dedup/self-heal (Material.tsx:82)", () => {
  it("dedups a duplicate sibling provider down to one host in the document", async () => {
    const first = render(<Material>first</Material>)
    // A second, unrelated React tree — same document, no shared context —
    // renders its own <Material>, exactly like a second micro-frontend root.
    const second = render(<Material>second</Material>)

    // Both providers SSR-mount a host synchronously on first paint (so
    // hydration matches); the post-mount effect dedups the pair to one.
    await waitFor(() => {
      expect(document.querySelectorAll(FILTER_HOST_SELECTOR)).toHaveLength(1)
    })

    first.unmount()
    second.unmount()
  })

  it("self-heals when the owning provider unmounts", async () => {
    const first = render(<Material>first</Material>)
    const second = render(<Material>second</Material>)

    await waitFor(() => {
      expect(document.querySelectorAll(FILTER_HOST_SELECTOR)).toHaveLength(1)
    })

    // `first` mounted first, so it is the first-in-document survivor and
    // `second`'s duplicate host was already deduped away above. Tearing
    // down the owning provider (route swap, micro-frontend unmount) removes
    // the surviving host from the document entirely.
    first.unmount()
    expect(document.querySelectorAll(FILTER_HOST_SELECTOR)).toHaveLength(0)

    // `second`'s MutationObserver — still connected — observes the removal,
    // coalesces to one reconcile on the next microtask, sees zero hosts,
    // and re-mounts its own so surfaces never reference an absent filter
    // graph (LQ review #7).
    await waitFor(() => {
      expect(document.querySelectorAll(FILTER_HOST_SELECTOR)).toHaveLength(1)
    })

    second.unmount()
  })

  it("disconnects its MutationObserver on unmount", async () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect")
    const { unmount } = render(<Material>content</Material>)

    await waitFor(() => {
      expect(document.querySelectorAll(FILTER_HOST_SELECTOR)).toHaveLength(1)
    })

    // `waitFor` above polls via its own internal MutationObserver and
    // disconnects it once satisfied — that's unrelated to Material's own
    // observer, so compare against the call count at this point rather
    // than asserting zero calls.
    const callsBeforeUnmount = disconnect.mock.calls.length
    unmount()
    expect(disconnect.mock.calls.length).toBe(callsBeforeUnmount + 1)

    disconnect.mockRestore()
  })

  it("a nested provider never mounts its own observer — only the outermost provider owns dedup", () => {
    const observeSpy = vi.spyOn(MutationObserver.prototype, "observe")
    const { unmount } = render(
      <Material>
        <Material default="clear">nested</Material>
      </Material>,
    )

    // One outer provider → one observer, regardless of nesting depth.
    expect(observeSpy).toHaveBeenCalledTimes(1)

    unmount()
    observeSpy.mockRestore()
  })
})
