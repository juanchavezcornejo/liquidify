"use client"

/**
 * Label — the icon + title pairing of `\@liquidify/react`.
 *
 * The web analogue of SwiftUI `Label` — a leading icon beside a title, the
 * canonical building block for menu rows, list items, and buttons. Renders
 * **no Liquid Glass material of its own**; the obligatory glass engine seam
 * ({@link useGlass}) is still called every render (ADR-0012 D3) but its props
 * are never applied — exactly like `Text`/`LabeledContent`.
 *
 * The title routes through the {@link Text} typography primitive (via the
 * shared `TextLabel` guard, ADR-0028) and renders as real semantic HTML: the
 * {@link LabelProps.as} axis chooses the element (`span` default, changeable to
 * any accepted TextElement; choose phrasing content within the span wrappers).
 * A bare `string | number` title is wrapped
 * in `Text`; any other `ReactNode` passes through so the caller keeps ownership
 * of its own typography. The icon is decorative (`aria-hidden`) — the title
 * always carries the accessible name, so even {@link LabelProps.variant}
 * `"iconOnly"` keeps the title in the DOM (visually hidden), mirroring SwiftUI's
 * rule that every `Label` initialiser mandates a title.
 *
 * @remarks
 * Geometry/colour resolve through `var(--lq-*)` tokens via the `data-variant`
 * selector in `styles.css` (ADR-0003).
 *
 * @example
 * ```tsx
 * <Label title="Favorites" icon={<Icon name="star.fill" />} />
 * <Label title="Trash" icon={<Icon name="trash" />} variant="iconOnly" />
 * <Label title="Version" as="strong" variant="titleOnly" />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, ReactNode } from "react"
import type { TextElement } from "../../components/text/text"
import type { ControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
// Local import alias — the shared seam type is itself named `LabelProps`,
// which would collide with this module's own `LabelProps` (Label's public
// props interface). Not re-exported (charter §2.2, no public alias).
import { type LabelProps as SharedLabelProps, TextLabel } from "../../shared/text-label"

export type { ControlProps } from "../../liquid-component-props"

/**
 * The rendered composition of a {@link Label} — the SwiftUI `.labelStyle(_:)`
 * built-ins collapsed to a single string union (a style modifier becomes one
 * `variant`, never a fan of booleans). `"titleAndIcon"` is `.automatic`.
 * `"iconOnly"` still keeps the title as the accessible name (visually hidden).
 */
export type LabelVariant = "titleAndIcon" | "iconOnly" | "titleOnly"

/**
 * Props for the {@link Label} component.
 *
 * Extends {@link ControlProps}, narrowed to `HTMLSpanElement` — the plain
 * (tint-free, non-sized) base — so `className` and the forwarded `ref`
 * (typed `Ref<HTMLSpanElement>`, charter §4) are inherited, always targeting
 * the root `<span>`. As a presentational, non-interactive pairing Label
 * exposes **no** `material` / `perf` (renders no glass surface), **no**
 * `size`, and **no** controlled state: `title`/`icon` are display content
 * flowing one direction (props → render).
 */
export interface LabelProps extends ControlProps<HTMLSpanElement> {
  /**
   * The title (SwiftUI `_:` / `title:`) — the accessible name, always present.
   * A `string | number` renders through the `TextLabel` guard into an internal
   * `Text`; any other `ReactNode` passes through unwrapped so the caller keeps
   * ownership of its typography.
   */
  readonly title: ReactNode

  /**
   * The leading icon (SwiftUI `systemImage:` / `icon:`). Decorative
   * (`aria-hidden`) — the title carries the accessible name. Omit for a
   * title-only label; ignored when {@link LabelProps.variant} is `"titleOnly"`.
   */
  readonly icon?: ReactNode

  /**
   * Which of the pairing to render (SwiftUI `.labelStyle(_:)`). `"iconOnly"`
   * keeps the title in the DOM (visually hidden) so the accessible name
   * survives.
   *
   * @defaultValue `"titleAndIcon"`
   */
  readonly variant?: LabelVariant

  /**
   * The HTML element the title's {@link Text} renders as, so the type carries
   * the intended semantics (SwiftUI has no analogue — a web affordance). Only
   * applies when the title is wrapped (a `string | number`); the root and title
   * wrappers remain spans, and the public ref still targets the outer span.
   * Use phrasing elements here. The accepted TextElement union is retained for
   * compatibility, but block/figcaption elements are not valid inside these
   * wrappers. Compose a separate Heading/Figure when those semantics are needed.
   *
   * @defaultValue `"span"`
   */
  readonly as?: TextElement

  /**
   * Per-instance typography override for the title `Text` (ADR-0028, charter
   * §2 — the catalog-wide typography seam name), spread last so an explicit
   * consumer value wins over the component default.
   *
   * @defaultValue `undefined`
   */
  readonly labelProps?: SharedLabelProps
}

/**
 * Label — the icon + title row of `\@liquidify/react`.
 *
 * Renders a single non-interactive `<span>` carrying the icon (decorative) and
 * the title (accessible name) through the {@link Text} primitive. There is no
 * moving element — Label is static, like `Text`/`LabeledContent`.
 *
 * @param props - See {@link LabelProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called every render but never applied — Label renders no glass.
 */
export const Label = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Label = ({
    title,
    icon,
    variant = "titleAndIcon",
    as = "span",
    labelProps,
    className,
    ref: forwardedRef,
  }: LabelProps): ReactElement => {
    // Engine seam (D3 / glass_required): called every render to satisfy the
    // obligatory-glass contract, but its props are never applied — Label renders
    // no glass surface, exactly like Text/LabeledContent.
    useGlass({ material: "clear", perf: "low" })

    const [, setRef] = useForwardedRef<HTMLSpanElement>(forwardedRef)

    const rootClassName = ["lq-label", className].filter(Boolean).join(" ")

    // The icon is decorative; drop it entirely in the title-only style.
    const showIcon = variant !== "titleOnly" && icon != null

    // iconOnly keeps the title as the accessible name — visually hidden, still in
    // the DOM (SwiftUI mandates a title on every Label initialiser).
    const titleClassName = variant === "iconOnly" ? "lq-label-visually-hidden" : "lq-label-title"

    return (
      <span ref={setRef} data-variant={variant} className={rootClassName}>
        {showIcon ? (
          <span aria-hidden="true" className="lq-label-icon">
            {icon}
          </span>
        ) : null}
        <span className={titleClassName}>
          <TextLabel as={as} variant="body" color="primary" {...labelProps}>
            {title}
          </TextLabel>
        </span>
      </span>
    )
  }
  Label.displayName = "Label"
  return Label
})()
