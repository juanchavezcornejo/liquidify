/**
 * Card — the opaque inset row-group card shared by `Form`'s `Section` and
 * `Form.Body` (LQ-721).
 *
 * A single, purely presentational `<div role="group">` built on the shared
 * {@link SolidPrimitive}: the fill + corner radius come from that primitive's
 * `.lq-solid` surface (the scheme-aware grouped-background fill,
 * `--lq-radius-14`), and `Card` layers the `--lq-card-pad` symmetric inset that
 * both the `Section` card and the header/footer-less `Form.Body` render
 * identically (spec `## Anatomy`). It also owns the **auto-inserted hairline row
 * separators**: every direct child but the first is preceded by the shared
 * {@link Divider} (`role="separator"`, horizontal), so a card of `N` rows draws
 * `N − 1` rules, none above the first or below the last.
 *
 * This is the shared home for the card treatment `Section`/`Form.Body`
 * previously duplicated verbatim — it is **not** exported from the package
 * (an internal `shared/` primitive, like {@link "./text-label"}/`thumb`/
 * `track`). It carries no glass surface and no moving element; the obligatory
 * `useGlass()` engine seam (ADR-0012 D3) stays on the host component, not
 * here.
 *
 * The caller supplies its own scoping `className` (`lq-section-card` /
 * `lq-form-body`) alongside the base `lq-card`, and passes `aria-labelledby`/
 * `aria-describedby` through when a header/footer names/describes the group.
 */
import { Children, type ReactElement, type ReactNode } from "react"
import { Divider } from "../components/divider/divider"
import { SolidPrimitive } from "./solid-primitive"

/**
 * Props for the {@link Card} shared primitive.
 */
export interface CardProps {
  /**
   * The row content. Every direct child but the first is preceded by an
   * auto-inserted hairline {@link Divider}.
   */
  readonly children: ReactNode

  /**
   * Extra class(es) appended after the base `lq-card` — the caller's scoping
   * hook (`lq-section-card` / `lq-form-body` / `lq-group-box`).
   */
  readonly className?: string

  /**
   * Auto-insert the hairline row {@link Divider} between rows. `true` (default)
   * is the `Section`/`Form.Body` posture — every direct child but the first is
   * preceded by a rule (`N` rows ⇒ `N − 1` separators). `false` is the
   * `GroupBox` posture — the card is the shared surface only (fill + radius +
   * inset), hosting arbitrary content with no row rules (SwiftUI `GroupBox`
   * draws none).
   */
  readonly separators?: boolean

  /** Accessible-name wiring, forwarded verbatim to the card root. */
  readonly "aria-labelledby"?: string

  /** Accessible-description wiring, forwarded verbatim to the card root. */
  readonly "aria-describedby"?: string

  /** Forwarded to the rendered card `<div>`. */
  readonly ref?: React.Ref<HTMLElement>
}

/**
 * Card — the shared opaque inset row-group card.
 *
 * @param props - See {@link CardProps}.
 */
export const Card = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Card = ({
    children,
    className,
    separators = true,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ref: forwardedRef,
  }: CardProps): ReactElement => {
    // Auto-inserted hairline separators (spec ## Anatomy): every nonempty
    // direct child but the first is preceded by the shared {@link Divider}.
    // React normalizes boolean children to null. Ignore these empty slots and
    // empty strings without changing the keys assigned by `Children.map`.
    // It assigns a stable key derived from each child. Every row keeps the same
    // Fragment/child position when it crosses index zero; only the separator
    // changes, so keyed row state and DOM identity survive insertion/reordering.
    // Suppressed (`separators={false}`) for the GroupBox surface posture, which
    // hosts arbitrary content with no row rules.
    let hasPreviousRow = false
    const rows = separators
      ? Children.map(children, (row) => {
          if (row == null || row === "") return null
          const showSeparator = hasPreviousRow
          hasPreviousRow = true
          return (
            <>
              {showSeparator ? <Divider /> : null}
              {row}
            </>
          )
        })
      : children

    return (
      // The fill + radius come from SolidPrimitive's `.lq-solid` base surface;
      // Card rides the `.lq-card` scoping class alongside it for the inset +
      // separators, and forwards ref/aria/role through as native props.
      // role="group" is the correct WAI-ARIA primitive for a static row-group
      // card with no form-association semantics (mirrors GroupBox), never a
      // native <fieldset>. It rides a component here, so no a11y lint fires.
      <SolidPrimitive
        // SolidPrimitive defaults to `as="div"`, so its ref is typed to the
        // concrete HTMLDivElement; CardProps widens to HTMLElement for callers,
        // and the rendered node is always a div, so the narrowing is sound.
        ref={forwardedRef as React.Ref<HTMLDivElement>}
        role="group"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className={["lq-card", className].filter(Boolean).join(" ")}
      >
        {rows}
      </SolidPrimitive>
    )
  }
  Card.displayName = "Card"
  return Card
})()
