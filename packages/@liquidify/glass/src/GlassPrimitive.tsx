"use client"

import { GlassMorphBoundary, useGlassMorphSurface } from "@liquidify/motion/react"
import type { ComponentPropsWithRef, CSSProperties, ElementType, ReactElement, Ref } from "react"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import type { GlassMaterial, GlassPerf } from "./layers/l1-svg-filter"
import { observeCurvature } from "./observe-curvature"
import { classifyShape, type GlassShape } from "./shape"
import { useGlass } from "./useGlass"

/** Props owned by {@link GlassPrimitive} itself, independent of the `as` element. */
interface GlassOwnProps {
  /**
   * Material of the glass surface — `frosted · regular · clear` (§06, D6).
   * Drives the `data-glass-material` attribute the cascade reads in
   * `glass.css` to pick the matching filter id. Defaults to the enclosing
   * `<Material default>`, else `"regular"`.
   */
  readonly material?: GlassMaterial
  /**
   * Per-surface perf override. Defaults from the enclosing `<Backdrop type>`
   * (`high` volatility opts into the edge-lensing filter). Set `"high"` on a
   * single surface to opt it in without raising the cost across the subtree.
   */
  readonly perf?: GlassPerf
  /**
   * Explicit silhouette override (§04). When omitted, the primitive
   * *measures*: the post-mount corner-radius observation classifies the box
   * (fully-rounded square → `circle`, fully-rounded oblong → `pill`, else
   * `rect`), so the lens follows the real shape with no opt-in. `squircle`
   * is never inferred — set it explicitly for iOS continuous corners.
   */
  readonly shape?: GlassShape
}

/**
 * Props for {@link GlassPrimitive}, polymorphic over the rendered element `E`.
 *
 * `as` refines the prop types: `<GlassPrimitive as="a" href="…" />` type-checks
 * the `href`, and `ref` is typed to the matching element (LQ review #5). The
 * element's own props are pulled from {@link ComponentPropsWithRef} and the
 * primitive's own props (`as`, `material`, `perf`) are removed so they cannot
 * collide.
 */
export type GlassPrimitiveProps<E extends ElementType = "div"> = GlassOwnProps & {
  /** Element or component to render as. Defaults to `"div"`. */
  readonly as?: E
} & Omit<ComponentPropsWithRef<E>, keyof GlassOwnProps | "as">

/**
 * CSS custom property that carries the host element's measured corner radius
 * to `glass.css` for shape-aware curvature (LQ-425). Read post-mount via
 * {@link ResizeObserver} so a runtime border-radius change re-syncs within
 * one animation frame.
 */
export const CORNER_RADIUS_VAR = "--lq-glass-corner-radius"

/**
 * Base glass surface. Composites the three layers into one rendered element
 * by applying the `lq-glass` class (which `glass.css` resolves to the L1–L3
 * token-backed styling). Other components build on this primitive; consumer
 * `className`, `ref`, and props are merged/forwarded.
 *
 * Polymorphic: `as` refines the accepted props and the `ref` type to the
 * rendered element (LQ review #5). Zero-config (§06): outside any
 * `<Material>` the underlying {@link useGlass} auto-mounts the shared filter
 * host, so a bare primitive renders the full material with no provider.
 *
 * The surface's `style` is the layer-composed `--lq-glass-*` custom
 * properties (the single ADR-0003 carve-out); a consumer `className` or
 * `style` overrides any one of them. The merged style is *spread* onto the
 * element, never written as a literal `style={…}`, so the carve-out is
 * satisfied by construction.
 *
 * @see §04 — three-layer compositing (CSS/SVG only)
 * @see ADR-0004 — styling via class + composed `--lq-glass-*` custom properties
 * @see ADR-0006 — material × perf filter selection + shape-aware curvature
 */
export function GlassPrimitive<E extends ElementType = "div">(props: GlassPrimitiveProps<E>): ReactElement {
  // The cast to the `"div"` instantiation is local to this destructure: it
  // gives TS a concrete shape to pull our own props off without erasing the
  // polymorphic boundary the caller sees. Safe because the own-prop names
  // (`as`, `material`, `perf`, `shape`) are not HTML attributes on any element — the
  // `Omit` in `GlassPrimitiveProps` keeps that invariant checkable at the
  // type level. `rest` is then spread back onto the element without further
  // inspection, so no own-prop leaks past the boundary.
  const {
    as,
    material,
    perf,
    shape,
    className,
    style,
    children,
    ref: consumerRef,
    ...rest
  } = props as GlassPrimitiveProps<"div"> & {
    children?: ReactElement
    ref?: Ref<HTMLElement>
  }
  const Tag = (as ?? "div") as ElementType

  // Shape-aware curvature (LQ-425). Measure the host's border-radius after
  // mount and on any size change, writing the result to --lq-glass-corner-radius
  // so the glass.css refraction mask can taper to the actual shape.
  //
  // The hosted element is tracked via `useState` (not `useRef`) so that the
  // sync/observe effect's dep list can include the node itself: if React
  // remounts the host (e.g. `as` changes from "div" to "a", or a parent
  // toggles its key) the new node triggers a re-run of the effect and the
  // ResizeObserver re-attaches to the live element. A `useRef` here would
  // capture the old node in the effect closure and never re-observe.
  const [hostEl, setHostEl] = useState<HTMLElement | null>(null)
  // Measured silhouette (§04): starts at "rect" (the SSR-safe default the
  // server also renders) and upgrades after the corner-radius measurement —
  // a state, not a DOM poke, so React owns the attribute across re-renders.
  const [measuredShape, setMeasuredShape] = useState<GlassShape>("rect")
  const setRef = useCallback(
    (node: HTMLElement | null): void => {
      setHostEl(node)
      // The destructure widened the ref type to the div-instantiation; the
      // actual rendered element may be polymorphic. Both branches cast back
      // to the local HTMLElement nullable so the forwarded ref still
      // receives the concrete node the consumer rendered.
      if (typeof consumerRef === "function") {
        ;(consumerRef as (n: HTMLElement | null) => void)(node)
      } else if (consumerRef !== null && consumerRef !== undefined && typeof consumerRef === "object") {
        ;(consumerRef as { current: HTMLElement | null }).current = node
      }
    },
    [consumerRef],
  )

  // Track the consumer's border-radius prop so a synchronous update re-syncs
  // the variable on the same tick (jsdom does not fire ResizeObserver in unit
  // tests; SSR-equivalent runtimes also lack it).
  const consumerBorderRadius = (style as CSSProperties | undefined)?.borderRadius
  const initialWrite = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => {
    if (hostEl === null) return
    const el = hostEl
    const measure = (): (() => void) | undefined => {
      initialWrite.current = undefined
      const cs = el.ownerDocument.defaultView?.getComputedStyle?.(el)
      // Prefer the computed border-radius; fall back to the inline consumer
      // value so a SSR-equivalent runtime without getComputedStyle still
      // propagates the prop. A numeric consumer value (React's implicit-px
      // shorthand) is widened to a CSS length so `String(8)` doesn't emit a
      // unit-less `8` for the custom property.
      //
      // Read all four corners so non-uniform radii (two or more distinct corner
      // values) produce the correct four-value shorthand rather than silently
      // using only the top-left corner as a uniform proxy.
      const tl = (cs?.borderTopLeftRadius ?? "").trim()
      const tr = (cs?.borderTopRightRadius ?? "").trim()
      const br = (cs?.borderBottomRightRadius ?? "").trim()
      const bl = (cs?.borderBottomLeftRadius ?? "").trim()
      const uniform = tl !== "" && tl === tr && tr === br && br === bl
      const computed = tl !== "" ? (uniform ? tl : `${tl} ${tr} ${br} ${bl}`) : ""
      let fallback = ""
      if (typeof consumerBorderRadius === "number") {
        fallback = `${consumerBorderRadius}px`
      } else if (typeof consumerBorderRadius === "string" && consumerBorderRadius !== "") {
        fallback = consumerBorderRadius
        /* v8 ignore start -- inline-style fallback only reached when getComputedStyle is absent (SSR-equivalent); jsdom supplies computed values, so this branch never runs under test */
      } else if (el.style.borderRadius !== "") {
        fallback = el.style.borderRadius
      }
      /* v8 ignore stop -- end of the SSR-equivalent inline-radius fallback branch (unreachable under jsdom) */
      // Prefer the computed longhands when they resolve to a *meaningful*
      // (non-zero) radius — this is what carries a non-uniform four-value
      // shorthand (two or more distinct corners) and a class-driven radius
      // through to the custom property. A computed zero is unresolved: jsdom (unit
      // env) resolves the border-radius longhands to zero rather than the real
      // declared value the way a real browser does, so a bare computed-first
      // order would clobber an explicit inline radius with zero under test.
      // Falling through to the inline value on a zero/empty computed keeps the
      // consumer's explicit radius while still letting genuine (non-zero)
      // computed corners win. In a real browser the two agree.
      const radius = computed !== "" && Number.parseFloat(computed) ? computed : fallback !== "" ? fallback : ""
      if (radius === "") return
      // Read geometry before any surface writes its inherited custom property.
      const px = Number.parseFloat(radius)
      const rect =
        uniform && Number.isFinite(px) && !radius.includes("%") && !radius.includes(" ")
          ? el.getBoundingClientRect()
          : null
      const nextShape = rect ? classifyShape(rect.width, rect.height, px) : null
      const changedRadius = el.style.getPropertyValue(CORNER_RADIUS_VAR) !== radius
      return () => {
        if (changedRadius) el.style.setProperty(CORNER_RADIUS_VAR, radius)
        if (nextShape !== null) setMeasuredShape(nextShape)
      }
    }
    // Initial reads run together during layout. Passive effects apply them before
    // the next resize delivery. A newer observation supersedes the initial read.
    initialWrite.current = measure()
    const unobserve = observeCurvature(el, measure)
    return () => {
      initialWrite.current = undefined
      unobserve?.()
    }
  }, [hostEl, consumerBorderRadius])

  // biome-ignore lint/correctness/useExhaustiveDependencies: Flush exactly the geometry pass scheduled for this node and inline radius.
  useEffect(() => {
    initialWrite.current?.()
    initialWrite.current = undefined
  }, [hostEl, consumerBorderRadius])

  // The surface contract (ADR-0007) lives in `useGlass`: it stamps
  // `data-glass-material`/`data-glass-perf`/`data-glass-backdrop` so *every*
  // consumer — not just this primitive — resolves the provider chain
  // identically, and the zero-config host auto-mount fires there too.
  // GlassPrimitive forwards its raw props and delegates; the attributes
  // arrive via `surface.props` rather than being hand-stamped here, so a
  // Button (direct `useGlass` consumer) and a GlassPrimitive agree.
  const surface = useGlass({
    className,
    style: style as CSSProperties | undefined,
    material,
    perf,
    shape: shape ?? measuredShape,
  })
  const morphRef = useGlassMorphSurface(setRef)
  // Spread order: surface props (className, data-glass-*) first, then `rest`
  // so a consumer-supplied attribute wins.
  return (
    <Tag ref={morphRef} {...surface.props} {...(rest as Record<string, unknown>)}>
      <GlassMorphBoundary>{children}</GlassMorphBoundary>
    </Tag>
  )
}
