import { getSharedScheduler, isSettled, stepSpring } from "./index"
import type { MorphRegistration } from "./morph-context"
import { collapseRect, type MorphRect, morphPath, nearestRect } from "./morph-geometry"

const axes = ["x", "y", "width", "height", "radius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"] as const
const spring = { stiffness: 500, damping: 2 * Math.sqrt(500) }
const focusSelector =
  "button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex='0']"
interface Shape {
  current: MorphRect
  target: MorphRect
  velocity: MorphRect
  layout: MorphRect
  box: MorphRect
  item?: MorphRegistration
  active: boolean
  opacity: number
  opacityVelocity: number
}
const zero = (): MorphRect => ({ x: 0, y: 0, width: 0, height: 0 })
const focusable = (node: HTMLElement) =>
  [...node.querySelectorAll<HTMLElement>(focusSelector)].find(
    (el) => !el.closest("[inert], [hidden], [aria-hidden='true']"),
  )

function measuredRect(node: HTMLElement, bounds: DOMRect): MorphRect {
  const rect = node.getBoundingClientRect()
  const css = getComputedStyle(node)
  const radius = (value: string) => {
    const values = value.split(" ").map((part) => {
      const number = Number.parseFloat(part) || 0
      return part.includes("%") ? (number * Math.min(rect.width, rect.height)) / 100 : number
    })
    return Math.min(rect.width / 2, rect.height / 2, ...values)
  }
  return {
    x: rect.x - bounds.x,
    y: rect.y - bounds.y,
    width: rect.width,
    height: rect.height,
    radius: radius(css.borderTopLeftRadius),
    topRightRadius: radius(css.borderTopRightRadius),
    bottomRightRadius: radius(css.borderBottomRightRadius),
    bottomLeftRadius: radius(css.borderBottomLeftRadius),
  }
}

/** DOM adapter: reads committed layout, owns only its decorative paint and motion. */
export function createMorphController(
  root: HTMLDivElement,
  layer: HTMLDivElement,
  path: SVGPathElement,
  items: Map<string, MorphRegistration>,
  options: () => { spacing: number; animated: boolean },
  invalidate: () => void,
) {
  const shapes = new Map<string, Shape>()
  const exitStyles = new Map<HTMLElement, Map<string, string>>()
  const resetExit = (node: HTMLElement) => {
    const saved = exitStyles.get(node)
    if (!saved) return
    for (const [property, value] of saved) {
      if (value) node.style.setProperty(property, value)
      else node.style.removeProperty(property)
    }
    exitStyles.delete(node)
  }
  let stop: (() => void) | undefined
  let initial = true
  const observed = new Set<HTMLElement>()
  const media = window.matchMedia("(prefers-reduced-motion: reduce)")
  const paint = () => {
    const rects = [...shapes.values()].map((shape) => shape.current)
    // Paint bounds follow the shapes independently of the CSS layout box.
    const left = Math.min(0, ...rects.map((r) => r.x))
    const top = Math.min(0, ...rects.map((r) => r.y))
    const right = Math.max(0, ...rects.map((r) => r.x + r.width))
    const bottom = Math.max(0, ...rects.map((r) => r.y + r.height))
    Object.assign(layer.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${right - left}px`,
      height: `${bottom - top}px`,
    })
    path.setAttribute("transform", `translate(${-left} ${-top})`)
    path.setAttribute("d", morphPath(rects, Math.max(0, options().spacing)))
    for (const shape of shapes.values()) {
      const content = shape.item?.content
      if (!content) continue
      // Crossfade through the middle half of the spring. Complementary
      // progress keeps icons visible even when a split reverses mid-flight.
      const fade = Math.min(1, Math.max(0, (shape.opacity - 0.25) * 2))
      const opacity = fade * fade * (3 - 2 * fade)
      const x = shape.current.x + (shape.current.width - shape.layout.width) / 2 - shape.layout.x
      const y = shape.current.y + (shape.current.height - shape.layout.height) / 2 - shape.layout.y
      content.style.translate = `${x}px ${y}px`
      if (opacity >= 1) content.style.removeProperty("opacity")
      else content.style.opacity = String(opacity)
    }
  }
  const finish = () => {
    stop?.()
    stop = undefined
    for (const [key, shape] of shapes) {
      if (!shape.active) {
        // Completion schedules a render. Restoring layout before the node is
        // hidden would push the remaining controls aside for a frame.
        if (shape.item && !shape.item.present) shape.item.content.style.opacity = "0"
        shape.item?.complete()
        shapes.delete(key)
      } else {
        shape.current = { ...shape.target }
        shape.velocity = zero()
        shape.opacity = 1
        shape.opacityVelocity = 0
      }
    }
    paint()
    root.dataset.morphAnimating = "false"
  }
  const tick = (dt: number) => {
    let settled = true
    // Small integration steps keep dropped frames and different refresh rates
    // from changing the spring trajectory or introducing an overshoot.
    const steps = Math.max(1, Math.ceil(Math.min(dt, 1 / 30) / (1 / 120)))
    const step = Math.min(dt, 1 / 30) / steps
    for (let frame = 0; frame < steps; frame++) {
      settled = true
      for (const shape of shapes.values()) {
        const opacityTarget = shape.active ? 1 : 0
        const opacity = stepSpring(
          { value: shape.opacity, velocity: shape.opacityVelocity },
          opacityTarget,
          step,
          spring,
        )
        shape.opacity = opacity.value
        shape.opacityVelocity = opacity.velocity
        settled = isSettled(opacity, opacityTarget, 0.001) && settled
        for (const axis of axes) {
          const next = stepSpring(
            { value: shape.current[axis] ?? 0, velocity: shape.velocity[axis] ?? 0 },
            shape.target[axis] ?? 0,
            step,
            spring,
          )
          shape.current[axis] = next.value
          shape.velocity[axis] = next.velocity
          settled = isSettled(next, shape.target[axis] ?? 0, 0.15) && settled
        }
      }
    }
    if (settled) finish()
    else paint()
  }
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(invalidate)
  const measure = () => {
    // Remove only engine-owned motion before reading natural layout, so the
    // animation's visual offset cannot feed back into its own target.
    for (const item of items.values()) {
      item.content.style.removeProperty("translate")
      if (item.present || item.node.hidden) resetExit(item.node)
    }
    for (const shape of shapes.values()) {
      const item = items.get(shape.item?.id ?? "")
      if (item && !item.present && shape.active) {
        exitStyles.set(
          item.node,
          new Map(
            ["position", "left", "top", "width", "height"].map((key) => [key, item.node.style.getPropertyValue(key)]),
          ),
        )
        Object.assign(item.node.style, {
          position: "absolute",
          width: `${shape.box.width}px`,
          height: `${shape.box.height}px`,
        })
      }
    }
    const bounds = root.getBoundingClientRect()
    // Positioned consumer wrappers may move as exits leave flow. Resolve each
    // exit against its real containing block, retaining the last group-relative
    // box without reparenting the DOM or disturbing input state.
    for (const shape of shapes.values()) {
      const item = items.get(shape.item?.id ?? "")
      if (!item || item.present || !exitStyles.has(item.node)) continue
      const parent = (item.node.offsetParent as HTMLElement | null) ?? root
      const parentBounds = parent.getBoundingClientRect()
      item.node.style.left = `${bounds.x + shape.box.x - parentBounds.x - parent.clientLeft + parent.scrollLeft}px`
      item.node.style.top = `${bounds.y + shape.box.y - parentBounds.y - parent.clientTop + parent.scrollTop}px`
    }
    const nextObserved = new Set<HTMLElement>([root])
    const targets = new Map<string, { rect: MorphRect; box: MorphRect; item: MorphRegistration }>()
    for (const item of items.values()) {
      nextObserved.add(item.node)
      if (item.surface) nextObserved.add(item.surface)
      if (!item.present || item.node.hidden) continue
      const rect = measuredRect(item.surface ?? item.node, bounds)
      if (rect.width && rect.height) targets.set(item.id, { rect, box: measuredRect(item.node, bounds), item })
    }
    for (const node of observed)
      if (!nextObserved.has(node)) {
        resetExit(node)
        observer?.unobserve(node)
        observed.delete(node)
      }
    for (const node of nextObserved)
      if (!observed.has(node)) {
        observer?.observe(node)
        observed.add(node)
      }
    for (const item of items.values()) {
      if (item.restoreFocus === false || targets.has(item.id) || !item.node.contains(document.activeElement)) continue
      const source = item.sourceId ? targets.get(item.sourceId)?.item : undefined
      const destination =
        item.returnFocusRef?.current ??
        (source ? focusable(source.node) : undefined) ??
        [...targets.values()].map(({ item: target }) => focusable(target.node)).find(Boolean)
      destination?.focus({ preventScroll: true })
    }
    const previous = new Map([...shapes].map(([key, shape]) => [key, { ...shape.current }]))
    let changed = false
    for (const [key, target] of targets) {
      const existing = shapes.get(key)
      if (existing) {
        changed ||= !existing.active || axes.some((axis) => existing.target[axis] !== target.rect[axis])
        existing.target = target.rect
        existing.layout = target.rect
        existing.box = target.box
        existing.item = target.item
        existing.active = true
      } else {
        const source = target.item.sourceId
        const origin =
          (source ? (previous.get(source) ?? targets.get(source)?.rect) : undefined) ??
          (previous.size ? nearestRect(target.rect, [...previous.values()]) : collapseRect(target.rect))
        changed = true
        shapes.set(key, {
          current: { ...(initial ? target.rect : origin) },
          target: target.rect,
          layout: target.rect,
          box: target.box,
          velocity: zero(),
          item: target.item,
          active: true,
          opacity: initial ? 1 : 0,
          opacityVelocity: 0,
        })
      }
      // Local material remains until there is a measured shared replacement.
      if (target.item.surface)
        target.item.surface.dataset.glassMorphSurface =
          target.item.surface.dataset.glassMorphTinted === "true" ? "tinted" : "shared"
    }
    for (const [key, shape] of shapes) {
      if (targets.has(key)) continue
      changed ||= shape.active
      shape.active = false
      shape.item = items.get(key)
      const source = shape.item?.sourceId
      // A departing surface fuses into the full destination silhouette.
      // Only an empty group has no material to merge into.
      shape.target = {
        ...((source ? targets.get(source)?.rect : undefined) ??
          (targets.size
            ? nearestRect(
                shape.current,
                [...targets.values()].map((t) => t.rect),
              )
            : collapseRect(shape.current))),
      }
    }
    if (initial || !options().animated || media.matches) {
      initial = false
      finish()
      return
    }
    if (changed && !stop) {
      root.dataset.morphAnimating = "true"
      stop = getSharedScheduler().subscribe(tick)
    }
    paint()
  }
  media.addEventListener("change", measure)
  window.addEventListener("resize", measure)
  window.addEventListener("scroll", invalidate, true)
  return {
    measure,
    destroy() {
      stop?.()
      observer?.disconnect()
      media.removeEventListener("change", measure)
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", invalidate, true)
      for (const item of items.values()) {
        item.content.style.removeProperty("translate")
        item.content.style.removeProperty("opacity")
        item.surface?.removeAttribute("data-glass-morph-surface")
      }
      for (const node of exitStyles.keys()) resetExit(node)
      shapes.clear()
    },
  }
}
