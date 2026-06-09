import type { ReactElement, ReactNode } from "react"
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import { coalesceMicrotask } from "./coalesce"
import { filterIdFor, type GlassPerf, GlassRefractionFilter } from "./layers/l1-svg-filter"

/** Value carried by the glass context. */
export interface GlassContextValue {
  /** Id of the default refraction filter (regular × low). */
  readonly filterId: string
  /**
   * Active perf budget for the subtree (LQ-425). Surfaces under this root
   * default their `perf` to this value; an individual `<GlassPrimitive>` can
   * still opt up or down via its own `perf` prop.
   */
  readonly perf: GlassPerf
}

const GlassContext = createContext<GlassContextValue | null>(null)

/**
 * Read the nearest {@link GlassRoot} context, or `null` when a surface is
 * rendered outside a root. Lets descendants discover the shared filter id
 * and active perf budget without prop-drilling.
 */
export function useGlassContext(): GlassContextValue | null {
  return useContext(GlassContext)
}

/** Props for {@link GlassRoot}. */
export interface GlassRootProps {
  /** Subtree that may contain glass surfaces. */
  readonly children?: ReactNode
  /**
   * Perf budget shared with every descendant glass surface (LQ-425).
   * `"low"` (default) is the SSR-safe single-octave filter; `"high"` adds
   * edge lensing and (eventually, LQ-426) chromatic aberration.
   */
  readonly perf?: GlassPerf
}

/**
 * Global mount for the glass engine. Injects the 6 material × perf SVG
 * refraction filters exactly once and provides the glass context to every
 * descendant surface (LQ-425; pre-LQ-425 the host carried a single static
 * filter). Two dedup layers keep the document at one filter graph:
 *
 * - **Nested roots** (one React tree) detect the existing context and skip
 *   the mount synchronously, so no second host ever renders.
 * - **Sibling roots** (separate React trees / portals / micro-frontends share
 *   one `document` but not one context) each render a host on first paint —
 *   SSR-consistent, so hydration matches — then, after mount, every root but
 *   the first-in-document removes its own host. The survivor is React-owned,
 *   so reconciliation stays intact. A `MutationObserver` keeps this invariant
 *   live: if the owning root later unmounts, a surviving root re-mounts the
 *   host, so surfaces never reference an absent filter graph.
 *
 * @see §04 — one filter graph per app; surfaces reference it by id
 * @see ADR-0004 — Glass engine styling
 * @see ADR-0006 — LQ-425 engine fidelity (material × perf filters)
 */
export function GlassRoot({ children, perf = "low" }: GlassRootProps): ReactElement {
  const existing = useContext(GlassContext)
  const hostRef = useRef<SVGSVGElement | null>(null)
  const [hostMounted, setHostMounted] = useState(true)

  useEffect(() => {
    if (existing !== null) {
      return
    }
    // Maintain the invariant "exactly one host in the document" continuously,
    // not just on first mount. Re-run on every relevant DOM mutation so the
    // election self-heals: if the owning root unmounts (micro-frontend
    // teardown, route swap), a surviving root reclaims the host instead of
    // leaving every surface pointing at a now-absent #lq-glass-refraction.
    const reconcile = (): void => {
      const hosts = document.querySelectorAll("svg.lq-glass-filter-host")
      if (hosts.length === 0) {
        // Self-heal: the owning root unmounted. Every surviving root sees the
        // empty document and remounts, so there may be a single frame with
        // duplicate hosts before the next reconcile dedups back to the
        // first-in-document. Harmless — the hosts share one filter id, and
        // `url(#id)` resolves to the first match (LQ review #7).
        setHostMounted(true)
      } else if (hosts[0] !== hostRef.current && hostRef.current !== null) {
        setHostMounted(false)
      }
    }

    // The observer watches the whole document, so it fires on unrelated DOM
    // churn (every component mount/unmount in a busy app). Coalesce bursts of
    // mutations into one reconcile per microtask so we run a single
    // querySelectorAll per task instead of one per mutation (LQ review #1).
    reconcile()
    const observer = new MutationObserver(coalesceMicrotask(reconcile))
    observer.observe(document.documentElement, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [existing])

  const contextValue = useMemo<GlassContextValue>(() => ({ filterId: filterIdFor("regular", "low"), perf }), [perf])

  if (existing !== null) {
    // A nested root inherits but cannot override the parent's perf budget —
    // the host filter graph is shared, so the perf decision belongs to the
    // outermost root. Surfaces still pick a different perf via their own
    // prop if they need to opt up or down.
    return <>{children}</>
  }
  return (
    <GlassContext.Provider value={contextValue}>
      {hostMounted && (
        <svg ref={hostRef} aria-hidden="true" focusable="false" className="lq-glass-filter-host">
          <defs>
            <GlassRefractionFilter />
          </defs>
        </svg>
      )}
      {children}
    </GlassContext.Provider>
  )
}
