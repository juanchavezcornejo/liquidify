import type { ComponentPropsWithoutRef, ElementType, ReactElement } from "react"
import type { GlassTier } from "./types"

/** Props for {@link GlassPrimitive}. Extends the intrinsic `div` props. */
export interface GlassPrimitiveProps extends ComponentPropsWithoutRef<"div"> {
  /** Element or component to render as. Defaults to `"div"`. */
  readonly as?: ElementType
  /** Rendering tier; selects the standard L1–L3 surface or cinematic L4. */
  readonly tier?: GlassTier
}

/**
 * Base glass surface. Composites the four layers into one rendered element by
 * applying the `lq-glass` class (which `glass.css` resolves to the L1–L3
 * token-backed styling) and exposing the negotiated tier as `data-tier` for
 * the deferred L4 pass. Other components build on this primitive; consumer
 * `className` and props are merged/forwarded.
 *
 * @see §04 — four-layer compositing
 * @see ADR-0004 — styling via class + `data-tier`, never computed inline style
 */
export function GlassPrimitive({
  as,
  tier = "standard",
  className,
  children,
  ...rest
}: GlassPrimitiveProps): ReactElement {
  const Tag = (as ?? "div") as ElementType
  const classes = className ? `lq-glass ${className}` : "lq-glass"
  return (
    <Tag className={classes} data-tier={tier} {...rest}>
      {children}
    </Tag>
  )
}
