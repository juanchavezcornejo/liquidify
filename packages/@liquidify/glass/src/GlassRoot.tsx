import type { ReactElement, ReactNode } from "react"
import { createContext, useContext } from "react"
import { GlassRefractionFilter, L1_FILTER_ID } from "./layers/l1-svg-filter"

/** Value carried by the glass context — currently the shared filter id. */
export interface GlassContextValue {
  /** Id of the once-mounted L1 refraction filter. */
  readonly filterId: string
}

const GlassContext = createContext<GlassContextValue | null>(null)

/**
 * Read the nearest {@link GlassRoot} context, or `null` when a surface is
 * rendered outside a root. Lets descendants discover the shared filter id
 * without prop-drilling.
 */
export function useGlassContext(): GlassContextValue | null {
  return useContext(GlassContext)
}

/** Props for {@link GlassRoot}. */
export interface GlassRootProps {
  /** Subtree that may contain glass surfaces. */
  readonly children?: ReactNode
}

/**
 * Global mount for the glass engine. Injects the shared L1 refraction SVG
 * filter exactly once — even when `GlassRoot` instances are nested, the inner
 * roots detect the existing context and skip a second mount — and provides
 * the glass context to every descendant surface.
 *
 * @see §04 — one filter graph per app; surfaces reference it by id
 * @see ADR-0004 — Glass engine styling
 */
export function GlassRoot({ children }: GlassRootProps): ReactElement {
  const existing = useContext(GlassContext)
  if (existing !== null) {
    return <>{children}</>
  }
  return (
    <GlassContext.Provider value={{ filterId: L1_FILTER_ID }}>
      <svg aria-hidden="true" focusable="false" className="lq-glass-filter-host">
        <defs>
          <GlassRefractionFilter />
        </defs>
      </svg>
      {children}
    </GlassContext.Provider>
  )
}
