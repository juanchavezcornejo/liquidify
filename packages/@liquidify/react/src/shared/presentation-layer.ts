"use client"

import { type Context, createContext, type RefObject, useContext, useLayoutEffect, useMemo } from "react"

/** Logical ownership follows React composition across body portals and subpath bundles. */
export interface PresentationLayer {
  readonly kind: "modal" | "popup"
  readonly parent: PresentationLayer | null
  readonly root: RefObject<HTMLElement | null>
  readonly trigger?: RefObject<HTMLElement | null>
  order: number
  active: boolean
}
interface LayerRegistry {
  readonly context: Context<PresentationLayer | null>
  readonly activityContext: Context<boolean>
  readonly layers: Set<PresentationLayer>
  readonly listeners: Set<() => void>
  readonly stackSnapshots: WeakMap<HTMLElement, string>
  order: number
}
const registryKey = Symbol.for("@liquidify/react/presentation-layers/v1")
const globalRegistry = globalThis as typeof globalThis & { [registryKey]?: LayerRegistry }
// Dropping unused overlay code may also drop its private registry initialization.
const registry = /* @__PURE__ */ ((): LayerRegistry =>
  (globalRegistry[registryKey] ??= {
    context: createContext<PresentationLayer | null>(null),
    activityContext: createContext(true),
    layers: new Set(),
    listeners: new Set(),
    stackSnapshots: new WeakMap(),
    order: 0,
  }))()
export const PresentationLayerContext = /* @__PURE__ */ (() => registry.context)()
export const PresentationActivityContext = /* @__PURE__ */ (() => registry.activityContext)()

const notify = (): void => {
  reconcileStacking()
  for (const listener of registry.listeners) listener()
}
/** Ref attachment can lag the open root (for example a hydration-gated Menu). */
export const refreshPresentationLayers = (): void => notify()

export const subscribePresentationLayers = (listener: () => void): (() => void) => {
  registry.listeners.add(listener)
  return () => {
    registry.listeners.delete(listener)
  }
}
export const ownsLayer = (owner: PresentationLayer, child: PresentationLayer): boolean => {
  for (let parent = child.parent; parent !== null; parent = parent.parent) if (parent === owner) return true
  return false
}
/** Descendants always precede owners, including initially open child-first effects. */
const frontmost = (layers: readonly PresentationLayer[]): PresentationLayer | undefined =>
  layers.reduce<PresentationLayer | undefined>((top, layer) => {
    if (top === undefined || ownsLayer(top, layer)) return layer
    if (ownsLayer(layer, top)) return top
    // Compare the first different ownership branch. A new modal subtree must
    // outrank every descendant of an older, unrelated modal subtree.
    const path = (entry: PresentationLayer): PresentationLayer[] => {
      const result = [entry]
      for (let parent = entry.parent; parent !== null; parent = parent.parent) result.unshift(parent)
      return result
    }
    const a = path(top),
      b = path(layer)
    let index = 0
    while (a[index] !== undefined && a[index] === b[index]) index++
    return (b[index]?.order ?? layer.order) >= (a[index]?.order ?? top.order) ? layer : top
  }, undefined)

/** Raise owned body portals above their modal without altering surface geometry.
 * Closed retained nodes keep their stack position until their exit unmounts. */
const reconcileStacking = (): void => {
  const inModalTree = (layer: PresentationLayer): boolean => {
    for (let current: PresentationLayer | null = layer; current !== null; current = current.parent) {
      if (current.kind === "modal") return true
    }
    return false
  }
  const ordered = [...registry.layers]
    .filter((layer) => layer.root.current !== null && inModalTree(layer))
    .sort((a, b) => (frontmost([a, b]) === b ? -1 : 1))
  ordered.forEach((layer, index) => {
    const root = layer.root.current
    if (root === null) return
    if (index === 0) {
      const previous = registry.stackSnapshots.get(root)
      if (previous !== undefined) {
        root.style.zIndex = previous
        registry.stackSnapshots.delete(root)
      }
      return
    }
    if (!registry.stackSnapshots.has(root)) registry.stackSnapshots.set(root, root.style.zIndex)
    root.style.setProperty("z-index", `calc(var(--lq-z-modal) + ${index})`)
  })
}

export const isFrontmostLayer = (layer: PresentationLayer): boolean =>
  frontmost([...registry.layers].filter((candidate) => candidate.active)) === layer
export const isFrontmostModal = (layer: PresentationLayer): boolean =>
  frontmost([...registry.layers].filter((candidate) => candidate.active && candidate.kind === "modal")) === layer

/** A deferred popup restore must not move focus behind a newer modal. */
export const canRestoreLayerFocus = (layer: PresentationLayer): boolean => {
  const modal = frontmost([...registry.layers].filter((candidate) => candidate.active && candidate.kind === "modal"))
  return modal === undefined || ownsLayer(modal, layer)
}

export const ownedLayerRoots = (owner: PresentationLayer): HTMLElement[] =>
  [...registry.layers]
    .filter((layer) => ownsLayer(owner, layer))
    .flatMap((layer) => (layer.root.current === null ? [] : [layer.root.current]))

export const layerContains = (layer: PresentationLayer, target: Node | null, includeTrigger = false): boolean =>
  target !== null &&
  (layer.root.current?.contains(target) === true ||
    (includeTrigger && layer.trigger?.current?.contains(target) === true) ||
    [...registry.layers].some(
      (candidate) =>
        candidate.active && ownsLayer(layer, candidate) && candidate.root.current?.contains(target) === true,
    ))

export const usePresentationLayer = (
  kind: PresentationLayer["kind"],
  open: boolean,
  root: RefObject<HTMLElement | null>,
  trigger?: RefObject<HTMLElement | null>,
): PresentationLayer => {
  const parent = useContext(PresentationLayerContext)
  const layer = useMemo<PresentationLayer>(
    () => ({ kind, parent, root, trigger, order: 0, active: false }),
    [kind, parent, root, trigger],
  )
  useLayoutEffect(() => {
    registry.layers.add(layer)
    notify()
    return () => {
      registry.layers.delete(layer)
      notify()
    }
  }, [layer])
  useLayoutEffect(() => {
    layer.active = open
    if (open) layer.order = ++registry.order
    notify()
  }, [layer, open])
  return layer
}
