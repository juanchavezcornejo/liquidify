"use client"

/**
 * MenuRow — the shared menu/listbox row primitive of the `@liquidify/react`
 * package (LQ-721).
 *
 * One flat row rendered as a `<div>` (NOT a `<button>`: a native button carries
 * UA chrome — border + gradient + bevel — that reads as a raised "3D" pill),
 * carrying a reserved leading slot + a {@link TextLabel}, disabled handling
 * (`aria-disabled` / `data-disabled`, click guarded), and the roving-focus
 * attributes (`data-menu-row-index` + `tabIndex`) a caller's own keyboard model
 * drives. It is the single source of the menu row shared by **Picker's `menu`
 * option** (`ariaRole="option"`, with a checkmark in the leading slot on the
 * selected row) and **ContextMenu's action item** (`ariaRole="menuitem"`, with
 * an optional leading icon and a `destructive` colour). Lives at `src/shared/`,
 * NOT under `components/<name>/`, so the five-file `component_files` convention
 * does not apply — a building block, like Popup / Thumb / Track.
 *
 * @remarks
 * Renders the `.lq-picker-option` element + styling verbatim (flat `--lq-radius-8`
 * row, instant 8%-label-tint hover, shared focus ring) so every menu in the
 * library — Picker's and ContextMenu's — is literally the same surface
 * (ADR-0003). Enter/Space activation is handled here (a `<div>` is not natively
 * activatable), mirroring the option's own key model; all other keys are
 * forwarded to `onKeyDown` (the caller's roving Arrow/Home/End model, or, for
 * Picker, the listbox container's).
 *
 * @example
 * ```tsx
 * // ContextMenu action row
 * <MenuRow label="Delete" destructive leading={<Icon name="trash" />}
 *   index={2} active={i === 2} onClick={remove} onKeyDown={onRoving} />
 *
 * // Picker menu option
 * <MenuRow ariaRole="option" label="Green" selected index={1} active={i === 1}
 *   leading={selected ? <Icon name="checkmark" /> : undefined} onClick={pick} />
 * ```
 */
import type { KeyboardEvent, MouseEvent, ReactElement, ReactNode } from "react"
import { type LabelProps, TextLabel } from "./text-label"

/** The ARIA role a MenuRow presents — a listbox `option` or a menu `menuitem`. */
export type MenuRowAriaRole = "menuitem" | "option"

/** Props for {@link MenuRow}. */
export interface MenuRowProps {
  /** The visible row label (also its accessible name). Text or an element. */
  readonly label: ReactNode
  /** The ARIA role: a listbox `option` or a menu `menuitem`. Defaults to `"menuitem"`. */
  readonly ariaRole?: MenuRowAriaRole
  /**
   * Leading slot content — a checkmark (Picker's selected option) or an action
   * icon (ContextMenu). The slot is reserved (fixed width) whenever it can hold
   * content — always for an `option` (so selected + unselected rows align), and
   * for a `menuitem` only when `leading` is supplied.
   */
  readonly leading?: ReactNode
  /**
   * Listbox selection — sets `aria-selected` and (by convention) drives whether
   * the caller passes a checkmark in `leading`. Only meaningful for `option`.
   */
  readonly selected?: boolean
  /** Menu destructive colour (`data-role="destructive"` → red label + icon). */
  readonly destructive?: boolean
  /** Disable the row — dimmed, `aria-disabled`, skipped by roving focus, not activatable. */
  readonly disabled?: boolean
  /** This row's position in the list — stamped as `data-menu-row-index` for roving focus. */
  readonly index: number
  /** Whether this row is the roving-focus cursor (`tabIndex=0`; `-1` otherwise). */
  readonly active: boolean
  /** Per-instance typography override forwarded to the label {@link TextLabel} (ADR-0028). */
  readonly labelProps?: LabelProps
  /** Run when the row is activated (pointer or keyboard). Guarded while `disabled`. */
  readonly onClick?: (event: MouseEvent<HTMLDivElement>) => void
  /** Forwarded the row's non-activation `keydown` — the caller's roving-focus model. */
  readonly onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void
  /** Class merged onto the row. */
  readonly className?: string
}

/** One menu/listbox row. See {@link MenuRowProps}. */
export const MenuRow = ({
  label,
  ariaRole = "menuitem",
  leading,
  selected,
  destructive = false,
  disabled = false,
  index,
  active,
  labelProps,
  onClick,
  onKeyDown,
  className,
}: MenuRowProps): ReactElement => {
  // Reserve the leading slot for every option (so selected + unselected rows
  // align on the label, exactly like Picker), and for a menuitem only when it
  // actually has a leading icon.
  const showLeading = leading !== undefined || ariaRole === "option"
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: `role` is set dynamically to an interactive role (menuitem|option); biome can't resolve the identifier to see it is non-static (Picker's static role="option" row is the precedent).
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-selected is only ever set when ariaRole==="option" (the ternary yields undefined for a menuitem), which biome can't see through the dynamic role.
    <div
      role={ariaRole}
      data-menu-row-index={index}
      tabIndex={active ? 0 : -1}
      aria-selected={ariaRole === "option" ? Boolean(selected) : undefined}
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      data-role={destructive ? "destructive" : undefined}
      className={[
        // Picker's option element AND styling verbatim, so every menu in the
        // library is the same surface; `.lq-menu-row` adds only the destructive
        // colour + leading-slot rules on top.
        "lq-picker-option",
        "lq-menu-row",
        disabled ? "lq-picker-option--disabled" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={(event) => {
        if (disabled) return
        onClick?.(event)
      }}
      onKeyDown={(e) => {
        // A div has no native activation — mirror the option's Enter/Space.
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          if (!disabled) e.currentTarget.click()
          return
        }
        // Everything else (Arrow/Home/End roving) goes to the caller's model
        // (ContextMenu's per-row handler, or Picker's listbox container).
        onKeyDown?.(e)
      }}
    >
      {showLeading ? (
        <span className="lq-menu-row-leading" aria-hidden="true">
          {leading}
        </span>
      ) : null}
      <TextLabel variant="body" color="inherit" {...labelProps}>
        {label}
      </TextLabel>
    </div>
  )
}
