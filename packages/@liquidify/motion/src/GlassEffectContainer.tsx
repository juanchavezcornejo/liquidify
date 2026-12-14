"use client"

import {
  type ComponentType,
  type HTMLAttributes,
  type Ref,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { GlassMorphBoundary, MorphGroupContext, type MorphRegistration, MorphSurfaceContext } from "./morph-context"
import { createMorphController } from "./morph-controller"

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export interface MorphMaterialProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>
  material?: "regular" | "clear" | "frosted"
}

function DefaultMaterial({ material, ...props }: MorphMaterialProps) {
  return <div {...props} data-morph-material={material} />
}

export interface GlassEffectContainerProps extends HTMLAttributes<HTMLDivElement> {
  /** Optional invalidation key for external CSS layout changes. */
  transitionKey?: string | number | boolean
  /** Maximum neck distance in measured CSS pixels; independent of layout gap. @defaultValue 16 */
  spacing?: number
  /** One shared base material. Component tint and focus styling stay local. @defaultValue "regular" */
  material?: MorphMaterialProps["material"]
  /** Shared decorative layer renderer. Must forward ref and className. */
  materialComponent?: ComponentType<MorphMaterialProps>
  /** Reduced motion always overrides this option. @defaultValue true */
  animated?: boolean
  ref?: Ref<HTMLDivElement>
}

/** Shared material behind live React controls. CSS owns placement; no DOM clones. */
export function GlassEffectContainerRoot({
  transitionKey,
  spacing = 16,
  material = "regular",
  materialComponent: Material = DefaultMaterial,
  animated = true,
  className,
  children,
  ref,
  ...props
}: GlassEffectContainerProps) {
  const id = `lq-morph-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const host = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const materialNode = useRef<HTMLDivElement>(null)
  const items = useRef(new Map<string, MorphRegistration>())
  const measure = useRef<() => void>(() => {})
  const options = useRef({ spacing, animated })
  const registry = useMemo(() => {
    let queued = false
    const invalidate = () => {
      if (queued) return
      queued = true
      queueMicrotask(() => {
        queued = false
        measure.current()
      })
    }
    return {
      invalidate,
      register(item: MorphRegistration) {
        if (items.current.has(item.id)) throw new Error(`Duplicate GlassEffectContainer.Item morphId: ${item.id}`)
        items.current.set(item.id, item)
        invalidate()
        return () => {
          items.current.delete(item.id)
          invalidate()
        }
      },
    }
  }, [])
  useBrowserLayoutEffect(() => {
    options.current = { spacing, animated }
  }, [spacing, animated])
  useBrowserLayoutEffect(() => {
    if (!host.current || !materialNode.current || !path.current) return
    const controller = createMorphController(
      host.current,
      materialNode.current,
      path.current,
      items.current,
      () => options.current,
      registry.invalidate,
    )
    materialNode.current.style.setProperty("clip-path", `url(#${id})`)
    materialNode.current.style.setProperty("--lq-morph-mask", `url(#${id}-mask)`)
    measure.current = controller.measure
    controller.measure()
    return () => {
      controller.destroy()
      measure.current = () => {}
    }
  }, [id, registry, Material])
  useBrowserLayoutEffect(() => {
    measure.current()
  }, [transitionKey, spacing, animated, children])
  const hostRef = useMemo(
    () => (node: HTMLDivElement | null) => {
      host.current = node
      const cleanup = typeof ref === "function" ? ref(node) : undefined
      if (ref && typeof ref === "object") ref.current = node
      return () => {
        host.current = null
        if (typeof cleanup === "function") cleanup()
        else if (typeof ref === "function") ref(null)
        else if (ref) ref.current = null
      }
    },
    [ref],
  )
  return (
    <MorphGroupContext.Provider value={registry}>
      <GlassMorphBoundary>
        <div
          {...props}
          ref={hostRef}
          className={`lq-glass-morph-group ${className ?? ""}`}
          data-glass-morph-group=""
          data-morph-state={transitionKey === undefined ? undefined : String(transitionKey)}
        >
          <svg className="lq-glass-morph-defs" aria-hidden="true" width="0" height="0">
            <defs>
              <clipPath id={id} clipPathUnits="userSpaceOnUse">
                <path id={`${id}-path`} ref={path} />
              </clipPath>
              <mask id={`${id}-mask`} x="0" y="0" width="1" height="1" maskUnits="objectBoundingBox">
                <use href={`#${id}-path`} fill="white" />
              </mask>
            </defs>
          </svg>
          <Material ref={materialNode} aria-hidden="true" className="lq-glass-morph-material" material={material} />
          {children}
        </div>
      </GlassMorphBoundary>
    </MorphGroupContext.Provider>
  )
}

export interface GlassEffectContainerItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Stable and unique inside the closest group, independent of React's key. */
  morphId: string
  /** Whether this item participates in the visible group. @defaultValue true */
  present?: boolean
  /** Explicit split origin and collapse destination; nearest geometry is the fallback. */
  sourceId?: string
  /** Preserve the subtree after exit. Hidden controls keep normal form semantics. @defaultValue false */
  keepMounted?: boolean
  /** Overrides sourceId's first available control for focus recovery. */
  returnFocusRef?: { readonly current: HTMLElement | null }
  /** Recover focus from concealed content. Disable when a composing owner handles the handoff. @defaultValue true */
  restoreFocus?: boolean
}

export function GlassEffectContainerItem({
  morphId,
  present = true,
  sourceId,
  keepMounted = false,
  returnFocusRef,
  restoreFocus = true,
  className,
  children,
  ...props
}: GlassEffectContainerItemProps) {
  const group = useContext(MorphGroupContext)
  const node = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLElement | null>(null)
  const registration = useRef<MorphRegistration | null>(null)
  const [retained, setRetained] = useState(present)
  if (present && !retained) setRetained(true)
  const registerSurface = useMemo(
    () => (next: HTMLElement | null, tinted: boolean) => {
      if (surface.current && next && surface.current !== next)
        throw new Error("GlassEffectContainer.Item accepts one surface. Wrap separate surfaces in separate items.")
      surface.current?.removeAttribute("data-glass-morph-surface")
      surface.current?.removeAttribute("data-glass-morph-tinted")
      surface.current = next
      if (next) next.dataset.glassMorphTinted = String(tinted)
      if (registration.current) registration.current.surface = next
      group?.invalidate()
    },
    [group],
  )
  const complete = () => {
    if (!present) setRetained(false)
  }
  useBrowserLayoutEffect(() => {
    if (!group || !node.current || !content.current) return
    const item: MorphRegistration = {
      id: morphId,
      node: node.current,
      content: content.current,
      surface: surface.current,
      present,
      sourceId,
      returnFocusRef,
      restoreFocus,
      complete,
    }
    registration.current = item
    const unregister = group.register(item)
    return () => {
      unregister()
      registration.current = null
    }
  }, [group, morphId])
  useBrowserLayoutEffect(() => {
    if (registration.current)
      Object.assign(registration.current, {
        present,
        sourceId,
        returnFocusRef,
        restoreFocus,
        surface: surface.current,
        complete,
      })
    if (!group && !present) setRetained(false)
    group?.invalidate()
  })
  const hidden = !present && !retained
  return (
    <div
      {...props}
      ref={node}
      className={`lq-glass-morph-item ${className ?? ""}`}
      data-glass-morph-item={morphId}
      data-morph-present={present}
      hidden={hidden || props.hidden}
      inert={!present || props.inert}
      aria-hidden={!present ? true : props["aria-hidden"]}
    >
      <div ref={content} className="lq-glass-morph-content">
        <MorphSurfaceContext.Provider value={group ? registerSurface : null}>
          {!hidden || keepMounted ? children : null}
        </MorphSurfaceContext.Provider>
      </div>
    </div>
  )
}
