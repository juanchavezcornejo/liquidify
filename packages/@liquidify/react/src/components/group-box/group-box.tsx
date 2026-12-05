"use client"

/**
 * GroupBox — the opaque titled container of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `GroupBox` — a titled card that groups related
 * content ("Account", "Terms", "Storage") behind a single, visually-distinct
 * surface so a screen reads as sections rather than an undifferentiated list.
 * Unlike every tinted or glass-surfaced control in the catalog, and unlike
 * `LabeledContent`'s opt-in `translucent` variant, GroupBox paints an
 * **opaque grouped-background fill by default** — it is material-less in the
 * same sense as {@link Gauge}/`EmptyState` (no `lq-glass` surface ever
 * mounts) but, unique among the plain presentational family, it is never
 * transparent either: the fill hides the backdrop completely.
 *
 * GroupBox is **purely presentational, non-interactive, and non-sizable**: it
 * has no value, no controlled state, and no gesture — a pure function of
 * `label` + `children`, re-evaluated on every render. Any statefulness inside
 * it (a nested `Toggle`'s `checked`, a `ProgressIndicator`'s `value`) belongs
 * entirely to its children.
 *
 * @remarks
 * Spec: LQ-tbd. Geometry and colour resolve entirely through `var(--lq-*)`
 * tokens via plain element/class selectors — including the
 * `.lq-group-box .lq-group-box` descendant selector that steps a nested
 * instance's fill one shade lighter — in `styles.css`; no raw units live in
 * source (ADR-0003). `label` routes through the shared `TextLabel` guard
 * (ADR-0028): a bare `string` is wrapped in the internal `Text`
 * (`variant="headline"`, `weight="semibold"`, `color="secondary"`), while any other `ReactNode`
 * (e.g. an icon+text composite) passes through unwrapped so the caller keeps
 * ownership of its own typography/icon. Nesting needs no explicit prop — it
 * is a purely structural/CSS-cascade consequence of composition, resolved by
 * the descendant selector alone.
 *
 * @example
 * ```tsx
 * <GroupBox label="Account">
 *   <LabeledContent label="Name" value="Ada Lovelace" />
 *   <LabeledContent label="Plan" value="Pro" />
 * </GroupBox>
 *
 * <GroupBox label={<><Icon name="doc-text" /> Terms</>}>
 *   <Toggle aria-label="I agree to the terms" />
 * </GroupBox>
 *
 * <GroupBox label="Storage">
 *   <GroupBox>
 *     <ProgressIndicator value={0.62} aria-label="Storage used" />
 *   </GroupBox>
 * </GroupBox>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, ReactNode, Ref } from "react"
import { useId } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { Card } from "../../shared/card"
import { type LabelProps, TextLabel } from "../../shared/text-label"

export type { ControlProps } from "../../liquid-component-props"

/**
 * Props for the {@link GroupBox} component.
 *
 * Extends {@link ControlProps}`<HTMLDivElement>` (ADR-0023; charter §4) — a
 * plain control base narrowed to the concrete root element, so no
 * `material`/`perf` (opaque-but-not-glass, confirmed by the reference) and no
 * `tint`/`size`: GroupBox has no tint surface and is not sizable. The
 * `<HTMLDivElement>` argument types the inherited `ref` as
 * `Ref<HTMLDivElement>`, truthfully targeting the `role="group"` root `<div>`
 * (the shared `Card` primitive's rendered element).
 *
 * @remarks
 * No controlled triad (ADR-0015/0017): GroupBox holds no value/state of its
 * own, so `label` and `children` are one-directional display content, not a
 * controlled/uncontrolled pair — there is nothing for a consumer to "change
 * back."
 */
export interface GroupBoxProps extends ControlProps<HTMLDivElement> {
  /**
   * The card's title (SwiftUI `GroupBox(_:content:)` / `GroupBox(content:label:)`).
   * A `string` routes through the `TextLabel` guard into an internal `Text`
   * (`variant="headline"`, `weight="semibold"`, `color="secondary"` by
   * default, overridable per-instance via `labelProps`) carrying the id the
   * root's `aria-labelledby` targets. A `ReactNode` (e.g. an icon+text
   * composite) passes through unwrapped so the caller keeps ownership of its
   * own typography and icon (`labelProps` has no effect on this shape).
   * Omitted, or supplied as a non-renderable value (`false` / `null` /
   * `true` / `""`), renders no label region and no `aria-labelledby` — an
   * intentionally unnamed group.
   */
  readonly label?: ReactNode

  /**
   * Per-instance typography override for a `string` `label` (ADR-0028,
   * charter §2) — spread last onto the internal `Text` so an explicit value
   * wins over the `headline`/`semibold`/`secondary` default. No effect when
   * `label` is a `ReactNode` (passes through `TextLabel` unwrapped) or
   * omitted/non-renderable.
   */
  readonly labelProps?: LabelProps

  /**
   * The grouped content (SwiftUI `{ … }` content closure, children role:
   * `content`) — content-agnostic: hosts `LabeledContent` rows, a `Toggle`,
   * a `ProgressIndicator`, or a nested `GroupBox`.
   */
  readonly children: ReactNode
}

/**
 * GroupBox — the material-less, opaque titled container of `\@liquidify/react`.
 *
 * Renders a single non-interactive `<div role="group">` (`.lq-group-box`)
 * carrying a conditional `aria-labelledby` — present only when `label` is a
 * renderable node, absent entirely otherwise (including `false`/`null`/
 * `true`/`""`). There is no moving element — GroupBox is static, like
 * `LabeledContent`/`Gauge`/`EmptyState`; nothing repositions, resizes, or
 * transitions on its own.
 *
 * @param props - See {@link GroupBoxProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - The {@link useGlass} call is the obligatory-glass engine seam (ADR-0012
 *   D3), called every render; its returned props are never applied — the
 *   root always paints the opaque grouped-background fill via CSS instead
 *   (a purely notional glass slot that is always empty).
 * - No `tabIndex`: GroupBox is never part of the tab sequence; any focusable
 *   descendant inside `children` is reached in natural DOM order.
 *
 * @example
 * ```tsx
 * <GroupBox label="Account">
 *   <LabeledContent label="Name" value="Ada Lovelace" />
 * </GroupBox>
 * ```
 */
export const GroupBox = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const GroupBox = ({ label, labelProps, children, className, ref: forwardedRef }: GroupBoxProps): ReactElement => {
    // Engine seam (D3 / glass_required): called every render, but GroupBox
    // never applies the returned props — the opaque fill is a flat token-driven
    // CSS background, not a glass surface (spec ## Anatomy / ## Glass).
    useGlass({ material: "clear", perf: "low" })

    const labelId = useId()
    // Renderable-node presence guard (audit §7 CONFIRMED fix): `false`, `null`,
    // `true`, and `""` are all non-rendering per React's own child-elision
    // rules (mirrored by TextLabel), so none of them may produce a label
    // region or a dangling `aria-labelledby` — only an actually-rendering
    // `label` does.
    const hasLabel = label != null && label !== false && label !== true && label !== ""

    // The root IS the shared Card (shared/card.tsx) — GroupBox reuses its opaque
    // grouped-background surface (fill + radius + symmetric inset) and its
    // role="group" verbatim, so no second group node mounts. `separators={false}`
    // opts out of Card's auto-hairline rows: GroupBox hosts arbitrary content
    // (a single Toggle, a ProgressIndicator, a nested GroupBox) with no row
    // rules, matching SwiftUI GroupBox. The `.lq-group-box` scoping class rides
    // alongside Card's `.lq-card` base, preserving the nested fill-elevation
    // descendant selector (`.lq-group-box .lq-group-box`) unchanged. Card's own
    // `ref` prop is typed `Ref<HTMLElement>` (it also serves non-div hosts);
    // the cast is sound here because Card always renders a `<div>` and
    // GroupBoxProps narrows the public ref to `Ref<HTMLDivElement>` (charter §4).
    return (
      <Card
        ref={forwardedRef as Ref<HTMLElement>}
        separators={false}
        aria-labelledby={hasLabel ? labelId : undefined}
        className={["lq-group-box", className].filter(Boolean).join(" ")}
      >
        {hasLabel ? (
          <div id={labelId} className="lq-group-box-label">
            <TextLabel variant="headline" weight="semibold" color="secondary" {...labelProps}>
              {label}
            </TextLabel>
          </div>
        ) : null}
        <div className="lq-group-box-content">{children}</div>
      </Card>
    )
  }
  GroupBox.displayName = "GroupBox"
  return GroupBox
})()
