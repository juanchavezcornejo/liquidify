import type { ComponentPropsWithRef, CSSProperties, ElementType, ReactElement } from "react"
import { useGlassContext } from "./GlassRoot"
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
}

/**
 * Props for {@link GlassPrimitive}, polymorphic over the rendered element `E`.
 *
 * `as` refines the prop types: `<GlassPrimitive as="a" href="…" />` type-checks
 * the `href`, and `ref` is typed to the matching element (LQ review #5). The
 * element's own props are pulled from {@link ComponentPropsWithRef} and the
 * primitive's own props (`as`, `cinematic`, `capabilities`) are removed so they
 * cannot collide.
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
 * Base glass surface. Composites the four layers into one rendered element by
 * applying the `lq-glass` class (which `glass.css` resolves to the L1–L3
 * token-backed styling) and exposing the negotiated tier as `data-tier` for
 * the deferred L4 pass. Other components build on this primitive; consumer
 * `className`, `ref`, and props are merged/forwarded.
 *
 * Polymorphic: `as` refines the accepted props and the `ref` type to the
 * rendered element (LQ review #5). In dev, a surface mounted outside a
 * {@link GlassRoot} is stamped with {@link MISSING_ROOT_ATTR} — the shared
 * `#lq-glass-refraction` filter is then absent and the browser may drop the
 * whole `backdrop-filter`, not just the warp (LQ review #2).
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
export function GlassPrimitive<E extends ElementType = "div">(props: GlassPrimitiveProps<E>): ReactElement {
  // The cast to the `"div"` instantiation is local to this destructure: it
  // gives TS a concrete shape to pull our own props off without erasing the
  // polymorphic boundary the caller sees. Safe because the three own-prop
  // names (`as`, `cinematic`, `capabilities`) are not HTML attributes on any
  // element — the `Omit` in `GlassPrimitiveProps` keeps that invariant
  // checkable at the type level. `rest` is then spread back onto the element
  // without further inspection, so no own-prop leaks past the boundary.
  const { as, cinematic, capabilities, className, style, children, ...rest } = props as GlassPrimitiveProps<"div"> & {
    children?: ReactElement
  }
  const Tag = (as ?? "div") as ElementType

  // Called unconditionally (Rules of Hooks); only read in the dev branch.
  const glassContext = useGlassContext()
  const devMissingRoot =
    process.env.NODE_ENV !== "production" && glassContext === null ? { [MISSING_ROOT_ATTR]: "" } : undefined

  const surface = useGlass({ cinematic, capabilities, className, style: style as CSSProperties | undefined })
  return (
    <Tag {...(rest as Record<string, unknown>)} {...surface.props} {...devMissingRoot}>
      {children}
    </Tag>
  )
}
