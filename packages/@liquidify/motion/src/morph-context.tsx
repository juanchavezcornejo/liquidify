"use client"

"use client"

import { createContext, type ReactNode, type Ref, useCallback, useContext } from "react"

export interface MorphRegistration {
  id: string
  node: HTMLDivElement
  content: HTMLDivElement
  surface: HTMLElement | null
  present: boolean
  sourceId?: string
  returnFocusRef?: RefObject
  restoreFocus?: boolean
  complete: () => void
}
type RefObject = { readonly current: HTMLElement | null }

export interface MorphRegistry {
  register: (item: MorphRegistration) => () => void
  invalidate: () => void
}

export const MorphGroupContext = createContext<MorphRegistry | null>(null)
export const MorphSurfaceContext = createContext<((node: HTMLElement | null, tinted: boolean) => void) | null>(null)

/** Stops a participating surface from implicitly enrolling its descendants. */
export function GlassMorphBoundary({ children }: { children: ReactNode }) {
  return <MorphSurfaceContext.Provider value={null}>{children}</MorphSurfaceContext.Provider>
}

/**
 * Component integration seam. Register the material host, preserving the public
 * ref target. Wrap its children in GlassMorphBoundary. Tinted surfaces retain
 * their component-owned fill; the shared renderer replaces their optical layer.
 */
export function useGlassMorphSurface<E extends HTMLElement>(ref?: Ref<E>, tinted = false): Ref<E> {
  const register = useContext(MorphSurfaceContext)
  return useCallback(
    (node: E | null) => {
      register?.(node, tinted)
      const cleanup = typeof ref === "function" ? ref(node) : undefined
      if (ref && typeof ref === "object") ref.current = node
      return () => {
        register?.(null, tinted)
        if (typeof cleanup === "function") cleanup()
        else if (typeof ref === "function") ref(null)
        else if (ref) ref.current = null
      }
    },
    [register, ref, tinted],
  )
}
