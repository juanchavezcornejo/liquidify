"use client"

/**
 * Combobox — the editable value-selection control of the `@liquidify/react`
 * package (LQ-750).
 *
 * SCAFFOLD STUB (component-agent-preamble §5 / TDD red): this file renders a
 * bare, unwired field shell so `combobox.test.tsx` / `combobox.e2e.spec.ts`
 * fail red against it. The public prop surface below is the SOURCE OF TRUTH
 * for the `/implement` phase (mirrors spec.md's SwiftUI → React prop map) —
 * it exists so the test suite typechecks against the real shape, but almost
 * none of it is wired: the input renders uncontrolled and ignores every
 * behavioural prop, the popup listbox never opens, there is no filtering, no
 * keyboard model, and no `aria-activedescendant` tracking.
 *
 * See spec.md for the full anatomy / states / interaction / accessibility
 * contract this stub is scaffolded from. No first-class SwiftUI analogue
 * (design-driven; HIG *Combo Boxes* + AppKit `NSComboBox` + WAI-ARIA APG
 * editable combobox).
 *
 * @remarks
 * Spec: LQ-750. Not yet tokenised/implemented — `/implement` replaces this
 * body while keeping the same public `ComboboxProps` shape.
 */
import { GlassPrimitive } from "@liquidify/glass"
import type { AriaAttributes, ReactElement, ReactNode } from "react"
import type { ControlProps } from "../../liquid-component-props"

export type { ControlProps } from "../../liquid-component-props"

/**
 * One suggestion in the Combobox's `items` collection.
 *
 * Mirrors `PickerItem`: `id` is the stable, consumer-supplied collection
 * identity (audit §16) — the React key and the identity `resolveCollection`
 * resolves duplicates against — never the visible label or `value` string.
 * `value` is the literal string written into the field when the row is
 * chosen; `label` defaults to `value` when omitted.
 */
export interface ComboboxItem {
  /** Stable identity, supplied by the consumer — never an array index. */
  readonly id: string
  /** The string committed into the field when this row is chosen. */
  readonly value: string
  /** Visible row content. Defaults to {@link ComboboxItem.value} when omitted. */
  readonly label?: ReactNode
  /** Skips this row on pointer tap and `↑`/`↓` active-option navigation. */
  readonly disabled?: boolean
}

/** The `autocomplete` behavioural axis — mapped 1:1 to `aria-autocomplete`. */
export type ComboboxAutocomplete = "list" | "both" | "none"

/**
 * Props for the {@link Combobox} component.
 *
 * Extends {@link ControlProps} (ADR-0023) — no `size`, no `tint`, no
 * `material`/`perf`, no `asChild` (a fixed wrapper+shell+input+chevron+popup
 * structure). The public `ref` targets the native `<input type="text">`
 * (cross-component API charter §4 "retarget" row), not the styling wrapper.
 */
export interface ComboboxProps
  extends ControlProps<HTMLInputElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The suggestion collection. Supplied via this prop, never as JSX children. */
  readonly items: readonly ComboboxItem[]

  /** Controlled field text. Switches Combobox to controlled mode for the value triad. */
  readonly value?: string
  /** Uncontrolled seed for the field text (read once). @defaultValue `""` */
  readonly defaultValue?: string
  /** Fires the next full string on every edit and on commit (free text or picked option). */
  readonly onChange?: (next: string) => void

  /** Controlled popup presentation. Switches Combobox to controlled mode for the open triad. */
  readonly open?: boolean
  /** Uncontrolled seed for the popup presentation. @defaultValue `false` */
  readonly defaultOpen?: boolean
  /** Fires on every open/close path. Hard-suppressed while `disabled`. */
  readonly onOpenChange?: (open: boolean) => void

  /** Fires only when a list option is committed (not on free-text commit). */
  readonly onSelect?: (item: ComboboxItem) => void

  /** Completion behaviour, mapped 1:1 to `aria-autocomplete`. @defaultValue `"list"` */
  readonly autocomplete?: ComboboxAutocomplete

  /** Secondary-gray prompt shown when the field is empty. Not a substitute for the accessible name. */
  readonly placeholder?: string

  /** Visible-row cap before the popup panel scrolls (inferred; open question 3). */
  readonly visibleItemCount?: number

  /** Native `disabled` on the input; dims, removes from tab order, hard-suppresses open. */
  readonly disabled?: boolean
}

/**
 * Combobox — the glass editable-field-plus-suggestions control of
 * `@liquidify/react`. See {@link ComboboxProps}; see spec.md for the full
 * behavioural contract this scaffold has not yet implemented.
 *
 * @param props - See {@link ComboboxProps}.
 */
export const Combobox = ({
  defaultValue = "",
  placeholder,
  disabled = false,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: ComboboxProps): ReactElement => {
  return (
    <div
      className={["lq-combobox", className].filter(Boolean).join(" ")}
      data-component="combobox"
      data-open="false"
      data-disabled={disabled || undefined}
    >
      <GlassPrimitive material="regular" className="lq-combobox-shell">
        <input
          ref={ref}
          type="text"
          role="combobox"
          defaultValue={defaultValue}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-haspopup="listbox"
          aria-expanded="false"
          aria-autocomplete="list"
          className="lq-combobox-input"
        />
        <button type="button" aria-label="Show suggestions" tabIndex={-1} className="lq-combobox-chevron">
          <span aria-hidden="true">⌄</span>
        </button>
      </GlassPrimitive>
    </div>
  )
}
