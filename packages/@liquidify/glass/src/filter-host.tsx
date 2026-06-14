"use client"

import type { ReactElement, Ref } from "react"
import { createRoot } from "react-dom/client"
import { GlassRefractionFilter } from "./layers/l1-svg-filter"

/**
 * The hidden SVG element carrying the shared refraction filter graph. One
 * per document (§04 "one filter graph"); rendered by {@link Material} when
 * present, or auto-mounted by the first bare glass surface (§06
 * zero-config) via {@link ensureFilterHost}.
 */
export function FilterHostSvg({ hostRef }: { readonly hostRef?: Ref<SVGSVGElement> }): ReactElement {
  return (
    <svg ref={hostRef} aria-hidden="true" focusable="false" className="lq-glass-filter-host">
      <defs>
        <GlassRefractionFilter />
      </defs>
    </svg>
  )
}

/** CSS selector every host election / dedup path keys off. */
export const FILTER_HOST_SELECTOR = "svg.lq-glass-filter-host"

// Documents with an auto-mount already scheduled this tick. Keyed by document
// (not module) so HMR / multi-window / test-swapped documents each get their
// own mount, and two surfaces mounting in the same commit schedule one root,
// not two (createRoot renders async, so a plain DOM query cannot dedupe).
const scheduled = new WeakSet<Document>()

/**
 * Zero-config auto-mount (§06): guarantee the document carries the shared
 * filter host. Called from `useGlass` on mount when no `<Material>` context
 * is present. Idempotent — an existing host (from `<Material>`, an earlier
 * surface, or another React tree) short-circuits. The auto-mounted root
 * lives for the document's lifetime; a later `<Material>` detects it as
 * first-in-document and skips its own host, so the one-graph invariant
 * holds in either mounting order.
 */
export function ensureFilterHost(): void {
  /* v8 ignore next -- SSR guard; jsdom always defines document, so the no-DOM early return is unreachable under test */
  if (typeof document === "undefined") return
  if (scheduled.has(document)) return
  /* v8 ignore next -- already-hosted short-circuit for a pre-existing <Material>/cross-tree host; the auto-mount unit tests start from an empty document so this querySelector path is exercised only via the dedicated dedup integration test, not the jsdom unit env */
  if (document.querySelector(FILTER_HOST_SELECTOR) !== null) return
  scheduled.add(document)
  const container = document.createElement("div")
  container.setAttribute("data-lq-glass-host-container", "")
  document.body.appendChild(container)
  createRoot(container).render(<FilterHostSvg />)
}
