import type { ComponentPropsWithRef, CSSProperties, ElementType, ReactElement, Ref } from "react"
import { useCallback, useEffect, useState } from "react"
import { useGlassContext } from "./GlassRoot"
import type { GlassMaterial, GlassPerf } from "./layers/l1-svg-filter"
import type { GlassCapabilities } from "./types"
import { useGlass } from "./useGlass"

/** Props owned by {@link GlassPrimitive} itself, independent of the `as` element. */
interface GlassOwnProps {
  /**
   * Opt in to the cinematic (L4) tier. The tier is always *negotiated* (via
   * {@link useGlass}): it upgrades only when WebGL is actually available, so a
   * surface can never be forced into cinematic on a device that cannot render
   * it. Defaults to off (standard L1–L3).
   */
  readonly cinematic?: boolean
  /** Override detected capabilities — primarily for SSR and tests. */
  readonly capabilities?: GlassCapabilities
  /**
   * Material tier of the glass surface (LQ-425). `regular` is the default;
   * `thick` deepens the warp for heavy panes, `chrome` refines it for window
   * chrome. Drives the `data-glass-material` attribute the cascade reads in
   * `glass.css` to pick the matching filter id.
   */
  readonly material?: GlassMaterial
  /**
   * Per-surface perf override (LQ-425). Defaults to the enclosing
   * {@link GlassRoot}'s `perf` prop (which itself defaults to `"low"`). Set
   * `"high"` on a single surface to opt it into the edge-lensing filter
   * without raising the cost across the whole subtree.
   */
  readonly perf?: GlassPerf
}

/**
 * Props for {@link GlassPrimitive}, polymorphic over the rendered element `E`.
 *
 * `as` refines the prop types: `<GlassPrimitive as="a" href="…" />` type-checks
 * the `href`, and `ref` is typed to the matching element (LQ review #5). The
 * element's own props are pulled from {@link ComponentPropsWithRef} and the
 * primitive's own props (`as`, `cinematic`, `capabilities`, `material`, `perf`)
 * are removed so they cannot collide.
 */
export type GlassPrimitiveProps<E extends ElementType = "div"> = GlassOwnProps & {
  /** Element or component to render as. Defaults to `"div"`. */
  readonly as?: E
} & Omit<ComponentPropsWithRef<E>, keyof GlassOwnProps | "as">

/**
 * Dev-only DOM marker stamped on a surface rendered outside a {@link GlassRoot}.
 * The repo bans `console.*` in shipped source, so the missing-root condition is
 * surfaced as an inspectable attribute instead of a log: visible in devtools and
 * assertable in tests, stripped in production (LQ review #2).
 *
 * The dev branch is gated on `process.env.NODE_ENV !== "production"`, so the
 * marker only appears when the consumer's bundler statically replaces
 * `NODE_ENV` (Vite, webpack, esbuild, tsup — all of `\@liquidify/*` ship
 * through one of these). Runtimes that do not perform the substitution will
 * read the variable at runtime; the attribute is harmless either way.
 */
export const MISSING_ROOT_ATTR = "data-lq-glass-root-missing"

/**
 * CSS custom property that carries the host element's measured corner radius
 * to `glass.css` for shape-aware curvature (LQ-425). Read post-mount via
 * {@link ResizeObserver} so a runtime border-radius change re-syncs within
 * one animation frame.
 */
export const CORNER_RADIUS_VAR = "--lq-glass-corner-radius"

/**
 * Base glass surface. Composites the four layers into one rendered element by
 * applying the `lq-glass` class (which `glass.css` resolves to the L1–L3
 * token-backed styling) and exposing the negotiated tier as `data-tier` for
 * the deferred L4 pass. Other components build on this primitive; consumer
 * `className`, `ref`, and props are merged/forwarded.
 *
 * Polymorphic: `as` refines the accepted props and the `ref` type to the
 * rendered element (LQ review #5). In dev, a surface mounted outside a
 * {@link GlassRoot} is stamped with {@link MISSING_ROOT_ATTR} — the shared
 * `#lq-glass-refraction-…` filters are then absent and the browser may drop
 * the whole `backdrop-filter`, not just the warp (LQ review #2).
 *
 * The tier is negotiated through {@link useGlass}, not taken on trust: passing
 * `cinematic` is a *request*, capability-gated to the SSR-safe standard tier
 * when WebGL is absent. The surface's `style` is the layer-composed
 * `--lq-glass-*` custom properties (the single ADR-0003 carve-out); a consumer
 * `className` or `style` overrides any one of them. The merged style is
 * *spread* onto the element, never written as a literal `style={…}`, so the
 * carve-out is satisfied by construction.
 *
 * @see §04 — four-layer compositing
 * @see ADR-0004 — styling via class + composed `--lq-glass-*` custom properties
 * @see ADR-0006 — material × perf filter selection + shape-aware curvature
 */
export function GlassPrimitive<E extends ElementType = "div">(props: GlassPrimitiveProps<E>): ReactElement {
  // The cast to the `"div"` instantiation is local to this destructure: it
  // gives TS a concrete shape to pull our own props off without erasing the
  // polymorphic boundary the caller sees. Safe because the own-prop names
  // (`as`, `cinematic`, `capabilities`, `material`, `perf`) are not HTML
  // attributes on any element — the `Omit` in `GlassPrimitiveProps` keeps that
  // invariant checkable at the type level. `rest` is then spread back onto
  // the element without further inspection, so no own-prop leaks past the
  // boundary.
  const {
    as,
    cinematic,
    capabilities,
    material,
    perf,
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

  // Called unconditionally (Rules of Hooks); only read in the dev branch.
  // Perf's `GlassRoot` fallback is no longer resolved here — `useGlass` owns it
  // (see the surface-contract comment on the `useGlass` call below).
  const glassContext = useGlassContext()
  const devMissingRoot =
    process.env.NODE_ENV !== "production" && glassContext === null ? { [MISSING_ROOT_ATTR]: "" } : undefined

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
  useEffect(() => {
    if (hostEl === null) return
    const el = hostEl
    const sync = (): void => {
      const cs =
        /* v8 ignore next 3 */
        typeof window !== "undefined" && typeof window.getComputedStyle === "function"
          ? window.getComputedStyle(el)
          : null
      // Prefer the computed border-radius; fall back to the inline consumer
      // value so a SSR-equivalent runtime without getComputedStyle still
      // propagates the prop. A numeric consumer value (React's implicit-px
      // shorthand) is widened to a CSS length so `String(8)` doesn't emit a
      // unit-less `8` for the custom property.
      //
      // Read all four corners so non-uniform radii (e.g. "8px 16px") produce
      // the correct four-value shorthand rather than silently using only the
      // top-left corner as a uniform proxy.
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
        /* v8 ignore next 3 */
      } else if (el.style.borderRadius !== "") {
        fallback = el.style.borderRadius
      }
      const radius = computed !== "" ? computed : fallback
      if (radius !== "") {
        el.style.setProperty(CORNER_RADIUS_VAR, radius)
      }
    }
    sync()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => ro.disconnect()
  }, [hostEl, consumerBorderRadius])

  // The surface contract (ADR-0007) lives in `useGlass`: it stamps
  // `data-glass-material`/`data-glass-perf` so *every* consumer — not just this
  // primitive — gets the platform blur and perf filter, and it owns the perf
  // override chain `prop > GlassRoot perf > "low"`. GlassPrimitive forwards its
  // raw props and delegates; the attributes arrive via `surface.props` rather
  // than being hand-stamped here, so a Button (direct `useGlass` consumer) and
  // a GlassPrimitive resolve perf identically.
  const surface = useGlass({
    cinematic,
    capabilities,
    className,
    style: style as CSSProperties | undefined,
    material,
    perf,
  })
  // Spread order: surface props (className, data-tier, data-glass-material/perf)
  // first, then `rest` so a consumer-supplied attribute wins. The dev-mode
  // missing-root marker stays last so it is never silently shadowed by a stray
  // consumer attr with the same key (it is a diagnostic, not a public override).
  return (
    <Tag ref={setRef} {...surface.props} {...(rest as Record<string, unknown>)} {...devMissingRoot}>
      {children}
    </Tag>
  )
}
