import type { ComponentPropsWithoutRef, ElementType, ReactElement } from "react"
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
 * when WebGL is absent. Per-surface visual overrides go through the consumer
 * `className` (which sets `--lq-glass-*` custom properties), never inline
 * style (ADR-0003/0004).
 *
 * @see §04 — four-layer compositing
 * @see ADR-0004 — styling via class + `data-tier`, never computed inline style
 */
export function GlassPrimitive({
  as,
  cinematic,
  capabilities,
  className,
  children,
  ...rest
}: GlassPrimitiveProps): ReactElement {
  const Tag = (as ?? "div") as ElementType
  const { props } = useGlass({ cinematic, capabilities, className })
  return (
    <Tag {...rest} {...props}>
      {children}
    </Tag>
  )
}
