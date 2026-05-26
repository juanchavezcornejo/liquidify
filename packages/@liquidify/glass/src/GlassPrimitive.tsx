import type { ComponentPropsWithoutRef, CSSProperties, ElementType, ReactElement, Ref } from "react"
import type { GlassCapabilities } from "./types"
import { useGlass } from "./useGlass"

/** Props for {@link GlassPrimitive}. Extends the intrinsic `div` props. */
export interface GlassPrimitiveProps extends ComponentPropsWithoutRef<"div"> {
  /**
   * Element or component to render as. Defaults to `"div"`.
   *
   * v0.1 limitation: `as` does not refine the prop types — props stay typed
   * as a `div`'s, so `as="a"` will not type-check an `href`. Polymorphic prop
   * inference is deferred; pass element-specific props through `rest` for now.
   */
  readonly as?: ElementType
  /**
   * Forwarded to the rendered element. Components building on the primitive
   * (focus management, measurement, WAAPI motion) need the live node, so the
   * ref is threaded through rather than swallowed. Typed loosely because `as`
   * is polymorphic.
   */
  readonly ref?: Ref<HTMLElement>
  /**
   * Opt in to the cinematic (L4) tier. The tier is always *negotiated* (via
   * {@link useGlass}): it upgrades only when WebGL is actually available, so a
   * surface can never be forced into cinematic on a device that cannot render
   * it. Defaults to off (standard L1–L3).
   */
  readonly cinematic?: boolean
  /** Override detected capabilities — primarily for SSR and tests. */
  readonly capabilities?: GlassCapabilities
}

/**
 * Base glass surface. Composites the four layers into one rendered element by
 * applying the `lq-glass` class (which `glass.css` resolves to the L1–L3
 * token-backed styling) and exposing the negotiated tier as `data-tier` for
 * the deferred L4 pass. Other components build on this primitive; consumer
 * `className` and props are merged/forwarded.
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
 */
export function GlassPrimitive({
  as,
  cinematic,
  capabilities,
  className,
  style,
  children,
  ref,
  ...rest
}: GlassPrimitiveProps): ReactElement {
  const Tag = (as ?? "div") as ElementType
  const { props } = useGlass({ cinematic, capabilities, className, style: style as CSSProperties | undefined })
  return (
    <Tag ref={ref} {...rest} {...props}>
      {children}
    </Tag>
  )
}
