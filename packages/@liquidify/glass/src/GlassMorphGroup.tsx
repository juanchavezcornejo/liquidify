"use client"

import { getSharedScheduler, isSettled, stepSpring } from "@liquidify/motion"
import { type HTMLAttributes, useEffect, useId, useLayoutEffect, useRef } from "react"
import { GlassPrimitive } from "./GlassPrimitive"
import type { GlassMaterial } from "./layers"
import { collapseRect, type MorphRect, morphPath, nearestRect } from "./morph-geometry"

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect
const axes = ["x", "y", "width", "height"] as const
const spring = { stiffness: 360, damping: 36 }
interface Shape {
  current: MorphRect
  target: MorphRect
  velocity: MorphRect
  node?: HTMLElement
}
const zero = (): MorphRect => ({ x: 0, y: 0, width: 0, height: 0 })

export interface GlassMorphGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Change with your CSS layout state. Items keep the same morphId across states. */
  transitionKey: string | number | boolean
  /** Maximum neck distance, in CSS pixels. Zero disables connections, not motion. */
  spacing?: number
  material?: GlassMaterial
  /** Disables interpolation; useful for breakpoint changes or user preferences. */
  animated?: boolean
}

/**
 * Shared, clipped glass behind unfiltered controls. CSS owns layout; the group
 * animates measured geometry, including display:none enters/exits. No DOM clones.
 * Import `@liquidify/glass/glass.css`. Rounded capsules only; do not nest items.
 */
export function GlassMorphGroup({
  transitionKey,
  spacing = 16,
  material = "regular",
  animated = true,
  className,
  children,
  ...props
}: GlassMorphGroupProps) {
  const id = `lq-morph-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const host = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const shapes = useRef(new Map<string, Shape>())
  const measure = useRef<() => void>(() => {})
  const options = useRef({ spacing, animated })
  options.current = { spacing, animated }

  useBrowserLayoutEffect(() => {
    const root = host.current
    if (!root) return
    root.querySelector<HTMLElement>(".lq-glass-morph-material")?.style.setProperty("clip-path", `url(#${id})`)
    let stop: (() => void) | undefined
    let initial = true
    const observed = new Set<Element>()
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const paint = () => {
      path.current?.setAttribute(
        "d",
        morphPath(
          [...shapes.current.values()].map((s) => s.current),
          Math.max(0, options.current.spacing),
        ),
      )
      for (const shape of shapes.current.values()) {
        const content = shape.node?.firstElementChild as HTMLElement | undefined
        if (!content) continue
        // Translate glyphs; never stretch them with their material.
        content.style.translate = `${shape.current.x - shape.target.x}px ${shape.current.y - shape.target.y}px`
        content.style.opacity = String(Math.min(1, shape.current.width / Math.max(1, shape.target.width)))
      }
    }
    const finish = () => {
      stop?.()
      stop = undefined
      for (const [key, shape] of shapes.current) {
        if (!shape.node) shapes.current.delete(key)
        else {
          shape.current = { ...shape.target }
          shape.velocity = zero()
        }
      }
      paint()
      root.dataset.morphAnimating = "false"
    }
    const tick = (dt: number) => {
      let settled = true
      for (const shape of shapes.current.values()) {
        for (const axis of axes) {
          const next = stepSpring(
            { value: shape.current[axis], velocity: shape.velocity[axis] },
            shape.target[axis],
            dt,
            spring,
          )
          shape.current[axis] = next.value
          shape.velocity[axis] = next.velocity
          settled &&= isSettled(next, shape.target[axis], 0.15)
        }
      }
      paint()
      if (settled) finish()
    }
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => measure.current())
    measure.current = () => {
      const bounds = root.getBoundingClientRect()
      const nodes = [...root.querySelectorAll<HTMLElement>("[data-glass-morph-item]")].filter(
        (node) => node.closest("[data-glass-morph-group]") === root,
      )
      const nextObserved = new Set<Element>([root, ...nodes])
      for (const node of observed)
        if (!nextObserved.has(node)) {
          observer?.unobserve(node)
          observed.delete(node)
        }
      for (const node of nextObserved)
        if (!observed.has(node)) {
          observer?.observe(node)
          observed.add(node)
        }
      const targets = new Map<string, { rect: MorphRect; node: HTMLElement }>()
      for (const node of nodes) {
        const rect = node.getBoundingClientRect()
        if (!rect.width || !rect.height) continue
        targets.set(node.dataset.glassMorphItem ?? "", {
          node,
          rect: {
            x: rect.x - bounds.x,
            y: rect.y - bounds.y,
            width: rect.width,
            height: rect.height,
            radius:
              Number.parseFloat(getComputedStyle(node).borderTopLeftRadius) || Math.min(rect.width, rect.height) / 2,
          },
        })
      }
      const previous = [...shapes.current.values()].map((s) => ({ ...s.current }))
      const hiddenFocus = nodes.find(
        (node) => node.contains(document.activeElement) && !targets.has(node.dataset.glassMorphItem ?? ""),
      )
      let changed = false
      for (const [key, target] of targets) {
        const existing = shapes.current.get(key)
        if (existing) {
          changed ||= axes.some((axis) => existing.target[axis] !== target.rect[axis]) || !existing.node
          existing.target = target.rect
          existing.current.radius = target.rect.radius
          existing.node = target.node
        } else {
          changed = true
          shapes.current.set(key, {
            current: initial ? { ...target.rect } : collapseRect(nearestRect(target.rect, previous)),
            target: target.rect,
            velocity: zero(),
            node: target.node,
          })
        }
      }
      for (const [key, shape] of shapes.current) {
        if (targets.has(key)) continue
        changed ||= !!shape.node
        shape.node = undefined
        shape.target = collapseRect(
          nearestRect(
            shape.current,
            [...targets.values()].map((t) => t.rect),
          ),
        )
      }
      if (initial || !options.current.animated || media.matches || targets.size === 0) finish()
      else if (changed && !stop) {
        root.dataset.morphAnimating = "true"
        stop = getSharedScheduler().subscribe(tick)
      }
      initial = false
      paint()
      if (hiddenFocus) {
        const focusTarget = [...targets.values()].find((target) =>
          target.node.querySelector("button:not(:disabled), a[href], input:not(:disabled), [tabindex='0']"),
        )
        focusTarget?.node
          .querySelector<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), [tabindex='0']")
          ?.focus({ preventScroll: true })
      }
    }
    measure.current()
    const preferenceChanged = () => measure.current()
    media.addEventListener("change", preferenceChanged)
    window.addEventListener("resize", preferenceChanged)
    return () => {
      stop?.()
      observer?.disconnect()
      media.removeEventListener("change", preferenceChanged)
      window.removeEventListener("resize", preferenceChanged)
      for (const shape of shapes.current.values()) {
        const content = shape.node?.firstElementChild as HTMLElement | undefined
        content?.style.removeProperty("translate")
        content?.style.removeProperty("opacity")
      }
      shapes.current.clear()
      measure.current = () => {}
    }
  }, [])

  useBrowserLayoutEffect(() => {
    measure.current()
  }, [transitionKey, spacing, animated, children])

  return (
    <div
      {...props}
      ref={host}
      className={`lq-glass-morph-group ${className ?? ""}`}
      data-glass-morph-group=""
      data-morph-state={String(transitionKey)}
    >
      <svg className="lq-glass-morph-defs" aria-hidden="true" width="0" height="0">
        <defs>
          <clipPath id={id} clipPathUnits="userSpaceOnUse">
            <path ref={path} />
          </clipPath>
        </defs>
      </svg>
      <GlassPrimitive aria-hidden="true" className="lq-glass-morph-material" material={material} />
      {children}
    </div>
  )
}

export interface GlassMorphItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Stable and unique inside the closest group. */
  morphId: string
}

export function GlassMorphItem({ morphId, className, children, ...props }: GlassMorphItemProps) {
  return (
    <div {...props} className={`lq-glass-morph-item ${className ?? ""}`} data-glass-morph-item={morphId}>
      <div className="lq-glass-morph-content">{children}</div>
    </div>
  )
}
