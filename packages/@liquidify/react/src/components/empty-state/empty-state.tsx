"use client"

/**
 * EmptyState — the placeholder view of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `ContentUnavailableView`: a centred vertical
 * flex stack (icon → title → description → children) rendered in place of
 * content that genuinely cannot be displayed — an empty list, a network
 * error, a search with no matches. Unlike every other control in the catalog,
 * EmptyState renders **no glass material of its own** — it joins {@link Text}
 * as a plain presentational primitive: a fully transparent background the
 * diagonal test-stripes show straight through.
 *
 * The root is a column flex container (`align-items: center`). Its direct
 * children are the optional icon, the body (title and description), and the
 * optional actions wrapper containing {@link EmptyStateProps.children |
 * children}. The body and actions use their own column groups and gaps.
 * `children` role: `accessory` (a
 * supplementary recovery-actions slot beside the prop-driven title/
 * description; charter §8 applicability row).
 *
 * EmptyState is **purely presentational, non-interactive, and non-sizable**:
 * it has no value, no controlled state, and is a pure function of its props,
 * re-evaluated on every render. Any statefulness — "is the list empty?" —
 * lives entirely in the caller, which decides whether to mount EmptyState at
 * all, mirroring SwiftUI's `if results.isEmpty { ContentUnavailableView(...) }`
 * overlay idiom.
 *
 * EmptyState does not participate in the glass engine at all — it imports no
 * `useGlass` and renders no `lq-glass` surface; it is registered in the
 * `glass_required` non-glass presentational exemption registry (audit §7,
 * coordinated with GroupBox/Text/Form).
 *
 * @remarks
 * Spec: LQ-tbd. Geometry, colour, and typography resolve entirely through
 * `var(--lq-*)` tokens in `styles.css`; no raw units live in source
 * (ADR-0003). Title/description render as native heading/text elements (rather
 * than through the shared `Text`/`TextLabel` primitives) to retain this fixed
 * body/actions anatomy and component-owned naming IDs. `Text` also supports
 * native IDs and heading elements; using it is not required here. Typography is
 * byte-for-byte the same `--lq-font-size-title2` / `--lq-font-weight-bold` /
 * `--lq-color-label-*` tokens `Text` would apply — a documented token-parity
 * case (charter §2 rule 5), so no `labelProps`/`descriptionProps` seam is
 * exposed.
 *
 * @example
 * ```tsx
 * <EmptyState
 *   title="No Bookmarks"
 *   icon={<Icon name="bookmark" />}
 *   description="Bookmarked pages will appear here."
 * >
 *   <Button variant="borderedProminent">Add Bookmark</Button>
 * </EmptyState>
 * ```
 */
import { type ReactElement, type ReactNode, useId } from "react"
import type { ControlProps } from "../../liquid-component-props"

/**
 * Props for {@link EmptyState} — a flat presentational surface. `title` is the
 * only required member; `description`, `icon`, and `children` are independently
 * optional.
 *
 * `ref` forwards to the rendered `<section>` root, typed `Ref<HTMLElement>`
 * (charter §4 — `<section>` has no narrower DOM interface than `HTMLElement`).
 */
export interface EmptyStateProps extends ControlProps {
  /** The accessible name — required; rendered as the heading-level title. */
  readonly title: string

  /**
   * Semantic title element, independent of its existing visual styling.
   * Choose the level that fits the surrounding document outline.
   * @defaultValue `"h2"`
   */
  readonly headingAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"

  /**
   * Secondary explanatory copy (SwiftUI `description: () -> Text?`). A
   * string/number renders through the component's own token-styled text
   * element; a `ReactNode` passes through unwrapped.
   */
  readonly description?: ReactNode

  /**
   * Decorative glyph, e.g. `<Icon name="bookmark" />` (SwiftUI
   * `systemImage:` / `image:`). Always `aria-hidden` regardless of what the
   * supplied node itself sets.
   */
  readonly icon?: ReactNode

  /**
   * Freeform slot the caller composes their own content into (SwiftUI
   * `actions: () -> Actions`) — typically `<Button>`s, e.g.
   * `variant="borderedProminent"` for the primary action. Rendered inside the
   * component's actions wrapper; the caller owns the supplied content.
   */
  readonly children?: ReactNode
}

/**
 * EmptyState — the glass-free placeholder view of `\@liquidify/react`.
 *
 * Renders a single non-interactive `className="lq-empty-state"` `<section>`
 * root (no `lq-glass` surface class). Its `aria-labelledby` gives it a native
 * `role="region"` mapping, so no explicit `role` attribute is written.
 *
 * @param props - See {@link EmptyStateProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - EmptyState does not participate in the glass engine at all — it imports
 *   no `useGlass` and renders no `lq-glass` surface; it is registered in the
 *   `glass_required` non-glass presentational exemption registry (audit §7,
 *   coordinated with GroupBox/Text/Form).
 *
 * @example
 * ```tsx
 * <EmptyState title="No Results" icon={<Icon name="magnifyingglass" />} />
 * ```
 */
export const EmptyState = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const EmptyState = ({
    className,
    title,
    headingAs: Title = "h2",
    description,
    icon,
    children,
    ref: forwardedRef,
  }: EmptyStateProps): ReactElement => {
    const titleId = useId()
    const descriptionId = useId()

    const rootClassName = ["lq-empty-state", className].filter(Boolean).join(" ")
    // Shared presence idiom: `null` and `undefined` both mean "absent" — fixes
    // the GroupBox-class bug where `description={null}` rendered an empty
    // labelled node and a dangling `aria-describedby` (audit §7).
    const hasDescription = description != null

    return (
      // A <section> with an accessible name maps natively to role="region" (no
      // explicit `role` attribute needed — and biome's useSemanticElements
      // rejects one) whenever it carries aria-labelledby, which it always does
      // here since `title` is required.
      <section
        ref={forwardedRef}
        aria-labelledby={titleId}
        aria-describedby={hasDescription ? descriptionId : undefined}
        className={rootClassName}
      >
        {icon != null ? (
          <span className="lq-empty-state-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <div className="lq-empty-state-body">
          <Title id={titleId} className="lq-empty-state-title">
            {title}
          </Title>
          {hasDescription ? (
            <div id={descriptionId} className="lq-empty-state-description">
              {description}
            </div>
          ) : null}
        </div>
        {children != null ? <div className="lq-empty-state-actions">{children}</div> : null}
      </section>
    )
  }
  EmptyState.displayName = "EmptyState"
  return EmptyState
})()
