"use client"

import type { ReactElement, ReactNode } from "react"
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import { coalesceMicrotask } from "./coalesce"
import { FILTER_HOST_SELECTOR, FilterHostSvg } from "./filter-host"
import { filterIdFor, type GlassMaterial } from "./layers/l1-svg-filter"

/** Value carried by the material context. */
export interface MaterialContextValue {
  /** Id of the default refraction filter (rect × low). */
  readonly filterId: string
  /**
   * Default material for every surface in the subtree (§06). A surface's
   * explicit `material` prop always wins: `prop ?? context ?? "regular"`.
   */
  readonly defaultMaterial: GlassMaterial
}

const MaterialContext = createContext<MaterialContextValue | null>(null)

/**
 * Read the nearest {@link Material} context, or `null` when a surface is
 * rendered outside any provider (the zero-config path — the surface then
 * auto-mounts the filter host itself, §06).
 */
export function useMaterialContext(): MaterialContextValue | null {
  return useContext(MaterialContext)
}

/** Props for {@link Material}. */
export interface MaterialProps {
  /** Subtree that may contain glass surfaces. */
  readonly children?: ReactNode
  /**
   * Default material for descendant surfaces — `frosted · regular · clear`
   * (§06). Named `default` (not `material`) so `<Material material=…>`
   * never stutters. Defaults to `"regular"`.
   */
  readonly default?: GlassMaterial
}

/**
 * Glass-material provider (§06, D7) — the era-two engine mount.
 * Scopes the default `material` for its subtree and owns the shared SVG
 * filter-host mount. Providers are optional (zero-config: a bare surface
 * auto-mounts the host); `<Material>` exists to set a scoped default and to
 * give apps an explicit mount point near the root.
 *
 * Two dedup layers keep the document at one filter graph:
 *
 * - **Nested providers** (one React tree) detect the existing context and
 *   skip the mount synchronously — they re-provide only the scoped default,
 *   so no second host ever renders.
 * - **Sibling providers** (separate React trees / portals / micro-frontends
 *   share one `document` but not one context) each render a host on first
 *   paint — SSR-consistent, so hydration matches — then, after mount, every
 *   provider but the first-in-document removes its own host. The survivor is
 *   React-owned, so reconciliation stays intact. A `MutationObserver` keeps
 *   this invariant live: if the owning provider later unmounts, a surviving
 *   provider re-mounts the host, so surfaces never reference an absent
 *   filter graph.
 *
 * @see §04 — one filter graph per document; surfaces reference it by id
 * @see §06 — the provider surface and the zero-config contract
 * @see ADR-0011 — provider surface (Theme / Material / Backdrop)
 */
export function Material({ children, default: defaultMaterial = "regular" }: MaterialProps): ReactElement {
  const existing = useContext(MaterialContext)
  const hostRef = useRef<SVGSVGElement | null>(null)
  const [hostMounted, setHostMounted] = useState(true)

  useEffect(() => {
    if (existing !== null) {
      return
    }
    // Maintain the invariant "exactly one host in the document" continuously,
    // not just on first mount. Re-run on every relevant DOM mutation so the
    // election self-heals: if the owning provider unmounts (micro-frontend
    // teardown, route swap), a surviving provider reclaims the host instead
    // of leaving every surface pointing at a now-absent filter graph.
    const reconcile = (): void => {
      const hosts = document.querySelectorAll(FILTER_HOST_SELECTOR)
      /* v8 ignore next 7 -- self-heal branch fires only when the owning provider is torn down mid-session (micro-frontend/route-swap MutationObserver race); the unit env mounts one stable host so the count is never 0 here */
      if (hosts.length === 0) {
        // Self-heal: the owning provider unmounted. Every surviving provider
        // sees the empty document and remounts, so there may be a single
        // frame with duplicate hosts before the next reconcile dedups back
        // to the first-in-document. Harmless — the hosts share one filter id,
        // and `url(#id)` resolves to the first match (LQ review #7).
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

  const contextValue = useMemo<MaterialContextValue>(
    () => ({ filterId: filterIdFor("rect", "low"), defaultMaterial }),
    [defaultMaterial],
  )

  if (existing !== null) {
    // A nested provider re-scopes the default material but never mounts a
    // second host — the filter graph belongs to the outermost provider (or
    // the zero-config auto-mount, whichever landed first).
    return <MaterialContext.Provider value={contextValue}>{children}</MaterialContext.Provider>
  }
  return (
    <MaterialContext.Provider value={contextValue}>
      {hostMounted && <FilterHostSvg hostRef={hostRef} />}
      {children}
    </MaterialContext.Provider>
  )
}
