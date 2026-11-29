/**
 * SolidPrimitive — the non-glass sibling of `GlassPrimitive` (LQ-721).
 *
 * The base **opaque** surface: a polymorphic container that applies the
 * `lq-solid` base class (the scheme-aware grouped-background fill + corner
 * radius) and forwards `as`/`className`/`style`/`ref` and every native prop of
 * the rendered element. Where `GlassPrimitive` resolves `lq-glass` to the
 * three-layer glass material, `SolidPrimitive` carries a flat token-driven fill
 * with **no glass effects** — no specular, no refraction, no `useGlass` seam,
 * no shape measurement.
 *
 * A `color` prop swaps the default grouped fill for any `--lq-color-system-*`
 * token (`red`, `gray-1`, …). It is applied via a `data-color` attribute the
 * `.lq-solid[data-color="…"]` cascade reads (mirroring the glass surface's
 * `data-glass-*` convention), so the scheme-aware `light-dark()` resolution
 * lives in `styles.css` and no raw colour is written inline (ADR-0003).
 *
 * It owns no row-group semantics of its own: consumers (e.g. the shared
 * {@link "./card"}) layer inset, separators, and `role="group"` on top by
 * appending their scoping class and passing native props through.
 *
 * Internal `shared/` primitive — **not** exported from the package (like
 * `Card`/`thumb`/`track`).
 */
import { useIncreaseContrastContext } from "@liquidify/glass"
import type { ComponentPropsWithRef, ElementType, ReactElement, Ref } from "react"

/**
 * A `--lq-color-system-*` fill token, minus the `--lq-color-system-` prefix and
 * the `-default-{light,dark}` scheme suffix. Every name resolves to a
 * scheme-aware `light-dark()` pair in `styles.css`. The full Apple system
 * palette, plus the six grouped greys.
 */
export type SolidColor =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "mint"
  | "teal"
  | "cyan"
  | "blue"
  | "indigo"
  | "purple"
  | "pink"
  | "brown"
  | "gray-1"
  | "gray-2"
  | "gray-3"
  | "gray-4"
  | "gray-5"
  | "gray-6"

/** Props owned by {@link SolidPrimitive} itself, independent of the `as` element. */
interface SolidOwnProps {
  /**
   * Fill colour — any `--lq-color-system-*` token ({@link SolidColor}). Sets the
   * `data-color` attribute the `.lq-solid` cascade maps to a scheme-aware
   * `light-dark()` background. Omitted → the default grouped-background fill.
   */
  readonly color?: SolidColor
}

/**
 * Props for {@link SolidPrimitive}, polymorphic over the rendered element `E`.
 *
 * `as` refines the prop types: `<SolidPrimitive as="section" />` type-checks the
 * section's props, and `ref` is typed to the matching element. The element's own
 * props are pulled from {@link ComponentPropsWithRef}; the primitive's own props
 * (`as`, `color`) are removed so they cannot collide. Unlike `GlassPrimitive`
 * there are no `material`/`perf`/`shape` axes — a solid surface has no filter to
 * parameterise.
 */
export type SolidPrimitiveProps<E extends ElementType = "div"> = SolidOwnProps & {
  /** Element or component to render as. Defaults to `"div"`. */
  readonly as?: E
} & Omit<ComponentPropsWithRef<E>, keyof SolidOwnProps | "as">

/**
 * Base solid surface. Applies the `lq-solid` class (which `styles.css` resolves
 * to the token-backed fill + radius) and forwards the consumer's `className`,
 * `style`, `ref`, and native props to the rendered element.
 *
 * Polymorphic: `as` refines the accepted props and the `ref` type to the
 * rendered element. The consumer `className` is appended after the base
 * `lq-solid` (base first, scope second), mirroring how `useGlass` prefixes
 * `lq-glass`. A `color` becomes the `data-color` attribute the cascade reads.
 *
 * @param props - See {@link SolidPrimitiveProps}.
 */
export const SolidPrimitive = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  function SolidPrimitive<E extends ElementType = "div">(props: SolidPrimitiveProps<E>): ReactElement {
    // The cast to the `"div"` instantiation is local to this destructure: it
    // gives TS a concrete shape to pull our own props (`as`, `color`) off without
    // erasing the polymorphic boundary the caller sees. Neither is an HTML
    // attribute on the rendered element — the `Omit` in `SolidPrimitiveProps`
    // keeps that checkable — so `rest` (including `style` and every other native
    // prop) is spread back onto the element unchanged, no own-prop leaking past
    // the boundary and no raw colour written inline (ADR-0003).
    const { as, color, className, children, ref, ...rest } = props as SolidPrimitiveProps<"div"> & {
      children?: ReactElement
      ref?: Ref<HTMLElement>
    }
    const Tag = (as ?? "div") as ElementType
    // Opaque surfaces participate in the color scope without acquiring glass
    // classes, styles or material/performance attributes. Explicit off/auto
    // scopes restore the ambient (OS-aware) palette inside an app-on ancestor.
    const contrast = useIncreaseContrastContext()

    return (
      <Tag
        ref={ref}
        className={["lq-solid", className].filter(Boolean).join(" ")}
        data-color={color}
        {...(rest as Record<string, unknown>)}
        data-lq-contrast={contrast?.level}
      >
        {children}
      </Tag>
    )
  }
  SolidPrimitive.displayName = "SolidPrimitive"
  return SolidPrimitive
})()
