/**
 * Card — the opaque inset row-group card shared by `Form`'s `Section` and
 * `Form.Body` (LQ-721).
 *
 * A single, purely presentational `<div role="group">` carrying the flat
 * grouped-background fill + corner radius + symmetric inset that both the
 * `Section` card and the header/footer-less `Form.Body` render identically
 * (spec `## Anatomy`): `--lq-radius-14`, the scheme-aware
 * `light-dark(--lq-color-bg-secondary, --lq-color-system-gray-3-default-dark)`
 * fill, and the `--lq-card-pad` inset — all on the `.lq-card` base class. It
 * also owns the **auto-inserted hairline row separators**: every direct child
 * but the first is preceded by the shared {@link Divider} (`role="separator"`,
 * horizontal), so a card of `N` rows draws `N − 1` rules, none above the first
 * or below the last.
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
import { useForwardedRef } from "./merge-refs"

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
   * hook (`lq-section-card` / `lq-form-body`).
   */
  readonly className?: string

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
export const Card = ({
  children,
  className,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ref: forwardedRef,
}: CardProps): ReactElement => {
  const [, setRef] = useForwardedRef<HTMLElement>(forwardedRef)

  // Auto-inserted hairline separators (spec ## Anatomy): every direct child
  // but the first is preceded by the shared {@link Divider}. `Children.map`
  // assigns a stable key derived from each child, so no manual `key` is needed.
  const rows = Children.map(children, (row, index) =>
    index > 0 ? (
      <>
        <Divider />
        {row}
      </>
    ) : (
      row
    ),
  )

  return (
    // biome-ignore lint/a11y/useSemanticElements: a static row-group card has no form-association semantics — role="group" on a plain <div> is the correct WAI-ARIA primitive (mirrors GroupBox), never a native <fieldset>.
    <div
      ref={setRef}
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className={["lq-card", className].filter(Boolean).join(" ")}
    >
      {rows}
    </div>
  )
}

Card.displayName = "Card"
