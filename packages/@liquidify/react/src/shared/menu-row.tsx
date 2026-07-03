"use client"

/**
 * MenuRow — the shared menu-item row primitive of the `@liquidify/react`
 * package (LQ-721).
 *
 * One `role="menuitem"` row — a leading icon slot + a {@link Text} label,
 * `data-role` for role colour (`default · destructive`), disabled handling
 * (`aria-disabled` / `data-disabled`, click guarded), and the roving-focus
 * attributes (`data-menu-row-index` + `tabIndex`) a caller's own keyboard
 * model drives. Extracted from ActionSheet's inline action row so
 * ActionSheet + ContextMenu render item rows from one source; ActionSheet
 * itself keeps its own inline rows for now (migrating it onto this primitive
 * is a deferred follow-up, spec.md §Out of scope). Lives at `src/shared/`,
 * NOT under `components/<name>/`, so the five-file `component_files`
 * convention does not apply — a building block, like Popup / Thumb / Track.
 *
 * @remarks
 * Reuses ActionSheet's row tokens verbatim (`--lq-action-sheet-control-fill`,
 * `--lq-radius-pill`, `--lq-space-12`/`--lq-space-20` padding,
 * `--lq-space-8` gap, `--lq-motion-hover-scale`) so a MenuRow list and an
 * ActionSheet action list read as one family (ADR-0003).
 *
 * @example
 * ```tsx
 * <MenuRow label="Delete" role="destructive" index={2} active={activeIndex === 2}
 *   onPress={remove} onKeyDown={onRovingKeyDown} />
 * ```
 */
import type { KeyboardEvent, ReactElement, ReactNode } from "react"
import "../styles.css"
import { Text } from "../components/text/text"

/** The role of a row — drives its label/icon colour (ADR-0019). */
export type MenuRowRole = "default" | "destructive"

/** Props for {@link MenuRow}. */
export interface MenuRowProps {
  /** The visible row label (also its accessible name). */
  readonly label: string
  /** Optional leading icon slot. */
  readonly icon?: ReactNode
  /** Semantic role: `default` (plain) or `destructive` (red). Defaults to `default`. */
  readonly role?: MenuRowRole
  /** Disable the row — dimmed, `aria-disabled`, skipped by roving focus, not activatable. */
  readonly disabled?: boolean
  /** This row's position in the list — stamped as `data-menu-row-index` for roving focus. */
  readonly index: number
  /** Whether this row is the roving-focus cursor (`tabIndex=0`; `-1` otherwise). */
  readonly active: boolean
  /** Run when the row is activated (pointer or keyboard). Guarded while `disabled`. */
  readonly onPress?: () => void
  /** Forwarded to the row's `keydown` — the caller's roving-focus keyboard model. */
  readonly onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void
  /** Class merged onto the row. */
  readonly className?: string
}

/** One menu-item row. See {@link MenuRowProps}. */
export const MenuRow = ({
  label,
  icon,
  role = "default",
  disabled = false,
  index,
  active,
  onPress,
  onKeyDown,
  className,
}: MenuRowProps): ReactElement => (
  <button
    type="button"
    role="menuitem"
    data-menu-row-index={index}
    tabIndex={active ? 0 : -1}
    aria-disabled={disabled || undefined}
    data-disabled={disabled || undefined}
    data-role={role}
    className={["lq-menu-row", className].filter(Boolean).join(" ")}
    onClick={() => {
      if (disabled) return
      onPress?.()
    }}
    onKeyDown={onKeyDown}
  >
    {icon !== undefined ? (
      <span className="lq-menu-row-icon" aria-hidden="true">
        {icon}
      </span>
    ) : null}
    <Text variant="body" color="inherit" weight="regular">
      {label}
    </Text>
  </button>
)
