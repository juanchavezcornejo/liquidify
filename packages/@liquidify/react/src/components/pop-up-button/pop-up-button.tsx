"use client"

/**
 * PopUpButton — the glass overlay menu control of the `@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Menu` (action/split forms) and
 * `Picker(…).pickerStyle(.menu)` (selection pop-up form), rendering Apple's
 * Liquid Glass material on the floating panel via the shared `<Popover>`
 * primitive (`src/overlay/overlay.tsx`).
 *
 * The closed trigger is a capsule-shaped button with a label and a trailing
 * `chevron.up.chevron.down` glyph; the open panel is a frosted-glass listbox
 * or menu anchored above the trigger. The trigger is NOT glass; the panel glass
 * is exclusively engine-owned via `<Popover.Content material="frosted">`.
 *
 * @remarks
 * Spec: LQ-720. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003). The shared `<Popover>` primitive is reused
 * for all three variants — no per-component overlay is invented (ADR-0016).
 *
 * @example
 * ```tsx
 * <PopUpButton
 *   aria-label="Size"
 *   items={[
 *     { value: "small", label: "Small" },
 *     { value: "medium", label: "Medium" },
 *     { value: "large", label: "Large" },
 *   ]}
 *   defaultValue="medium"
 *   onChange={setSize}
 * />
 * ```
 */
import {
  type AriaAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useRef,
  useState,
} from "react"
import type { LiquidColor, TintableControlProps } from "../../liquid-component-props"
import { Popover } from "../../overlay/overlay"
import "../../styles.css"

export type { LiquidColor, TintableControlProps } from "../../liquid-component-props"

/**
 * One item in the {@link PopUpButton} value-select or action model.
 *
 * `value` is the stable controlled key; `label` is the visible content;
 * `disabled` greys the item and skips keyboard navigation; `role` marks a
 * destructive item (red label); `onSelect` fires when the item is activated
 * (action/split variants).
 */
export interface PopUpItem {
  /** Stable key — committed as the selection value or used to identify the action. */
  readonly value: string
  /** Visible item content: text or an icon node. */
  readonly label: ReactNode
  /** Optional leading icon for the trigger or item. */
  readonly icon?: ReactNode
  /** When `true`, the item is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /**
   * When `"destructive"`, the item label renders in the system-red
   * destructive token (ADR-0019); the position and literal text also carry
   * the semantic meaning.
   */
  readonly role?: "destructive"
  /** Fires when this item is activated (action/split variants). */
  readonly onSelect?: () => void
}

/**
 * Props for the {@link PopUpButton} component.
 *
 * Extends {@link TintableControlProps} — the tintable interactive-control base —
 * so the surface (`className`), the forwarded `ref`, `asChild`, and the
 * restricted system-colour `tint` are inherited. As a control it exposes no
 * `material` / `perf` / `size` (glass is on the panel only; the control is not
 * sizable, ADR-0023). It adds the value-bearing string controlled triad
 * (ADR-0015), the open/closed controlled triad (forwarded to `<Popover>`), the
 * items model, and the `variant` axis.
 *
 * @remarks
 * The control renders no group text of its own, so an accessible name **must**
 * be supplied via `aria-label` / `aria-labelledby`. `asChild` is inherited from
 * the base but unused (ADR-0016). No `useLiquidLens` — this control has no
 * traveling indicator (spec § Interaction).
 */
export interface PopUpButtonProps extends TintableControlProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The selectable or actionable options, rendered in order. At least one item is required. */
  readonly items: readonly PopUpItem[]

  /**
   * Visual/behavioural variant — selects the trigger kind, ARIA role, and panel role.
   *
   * - `"selection"` — `Picker(.menu)` form: label shows current value; `aria-haspopup="listbox"`;
   *   selected option has ✓ marker; `onChange` fires on pick.
   * - `"action"` — `Menu` form: fixed label; no persistent selection; `aria-haspopup="menu"`.
   * - `"split"` — `Menu(primaryAction:)` form: label area fires `onPrimaryAction`; a separate
   *   disclosure `<button aria-label="Show menu">` opens the panel.
   *
   * @defaultValue `"selection"`
   */
  readonly variant?: "selection" | "action" | "split"

  /**
   * Optional trigger label content (text or node). For the selection variant the
   * current value's label is shown by default; for action/split the `label` prop
   * is the fixed trigger text.
   */
  readonly label?: ReactNode

  /**
   * Optional leading icon slot on the trigger button (split / custom-label form).
   */
  readonly icon?: ReactNode

  // ---- Selection value triad (selection variant only) ----

  /**
   * Controlled selected value. Passing this switches PopUpButton to controlled
   * mode for the selection triad: the rendered selection always reflects this
   * value and the consumer owns it via {@link PopUpButtonProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selected value (selection variant only).
   * Ignored once {@link PopUpButtonProps.value} is supplied.
   *
   * @defaultValue `items[0].value`
   */
  readonly defaultValue?: string

  /**
   * Fires with the newly-selected item's `value` string whenever a selection
   * changes (selection variant only). Always called, in both controlled and
   * uncontrolled modes.
   */
  readonly onChange?: (next: string) => void

  // ---- Open/closed triad (forwarded to <Popover>) ----

  /**
   * Controlled open state forwarded to the `<Popover>` primitive. Passing this
   * switches the open/close state to controlled mode.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean

  /**
   * Fires with the next boolean whenever the popover opens or closes — trigger
   * click, item select, outside click, or Escape.
   */
  readonly onOpenChange?: (open: boolean) => void

  // ---- Split variant ----

  /**
   * When provided, converts the trigger to split-button form (`variant="split"`):
   * the label area fires this callback directly; a separate disclosure
   * `<button aria-label="Show menu">` opens the panel.
   */
  readonly onPrimaryAction?: () => void

  // ---- Whole-control disable ----

  /**
   * When `true`, disables the whole control: `data-disabled` + `aria-disabled`
   * + native `<button disabled>` on the trigger(s); not focusable; label +
   * chevron muted to `--lq-color-label-tertiary`.
   */
  readonly disabled?: boolean

  /**
   * Forwarded ref to the root `<div>` element.
   */
  readonly ref?: Ref<HTMLDivElement>

  /**
   * System-accent of the trigger label and chevron (the SwiftUI `.tint(_:)` analogue),
   * drawn from the restricted {@link LIQUID_COLORS} palette and applied via the
   * `data-tint` attribute selector in CSS. The open panel chrome stays neutral
   * regardless of tint.
   */
  readonly tint?: LiquidColor
}

/**
 * PopUpButton — the glass overlay menu control of `@liquidify/react`.
 *
 * Renders a root `<div>` with `data-variant`, `data-tint`, `data-disabled`, and
 * `data-state` attributes wrapping a `<Popover>` compound. The trigger is a
 * capsule-shaped button (not glass); the open panel is a `Popover.Content`
 * with `material="frosted"` portalled to `document.body`. Three variants are
 * supported: `selection` (listbox), `action` (menu), `split` (primary-action +
 * disclosure).
 *
 * Controlled or uncontrolled per ADR-0015; keyboard per APG Select-Only Combobox
 * / Menu Button patterns; Escape/outside-click dismiss handled by `Popover`.
 * No `useLiquidLens` — this control has no traveling indicator (spec § Interaction).
 *
 * @param props - See {@link PopUpButtonProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR).
 * - Styling tokens-only (ADR-0003).
 * - Glass surface via `<Popover.Content material="frosted">` only — the trigger
 *   is not glass (spec § Anatomy).
 *
 * @example
 * ```tsx
 * <PopUpButton aria-label="Size" items={items} defaultValue="medium" onChange={setSize} />
 * ```
 */
export const PopUpButton = ({
  items,
  variant = "selection",
  label,
  icon,
  value: controlledValue,
  defaultValue,
  onChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  onPrimaryAction,
  disabled = false,
  tint,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PopUpButtonProps): ReactElement => {
  // ---- Selection value triad ----
  const isValueControlled = controlledValue !== undefined
  const [internalValue, setInternalValue] = useState<string>(defaultValue ?? items[0]?.value ?? "")
  const selectedValue = isValueControlled ? controlledValue : internalValue

  // ---- Open/closed triad (owned by <Popover> but mirrored for data-state) ----
  const isOpenControlled = controlledOpen !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const open = isOpenControlled ? (controlledOpen as boolean) : internalOpen

  const handleOpenChange = useCallback(
    (next: boolean): void => {
      if (!isOpenControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isOpenControlled, onOpenChange],
  )

  const triggerRef = useRef<HTMLButtonElement>(null)

  // Select an item in the selection variant
  const selectItem = (item: PopUpItem): void => {
    if (item.disabled) return
    if (!isValueControlled) setInternalValue(item.value)
    onChange?.(item.value)
    handleOpenChange(false)
  }

  // Activate an action/split menuitem
  const activateItem = (item: PopUpItem): void => {
    if (item.disabled) return
    item.onSelect?.()
    handleOpenChange(false)
  }

  const isSelection = variant === "selection"
  const isSplit = variant === "split"
  const hasPopup = isSelection ? "listbox" : "menu"
  const panelRole = isSelection ? "listbox" : "menu"

  // Handle keyboard open on trigger (ArrowDown also opens)
  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      if (!disabled) handleOpenChange(true)
    }
  }

  // Render options/items inside the panel
  const renderPanelItems = (): ReactElement[] =>
    items.map((item) => {
      if (isSelection) {
        const isSelected = item.value === selectedValue
        return (
          <div
            key={item.value}
            role="option"
            aria-selected={isSelected}
            aria-disabled={item.disabled ? "true" : undefined}
            data-role={item.role}
            className={["lq-pop-up-button-option", item.disabled ? "lq-pop-up-button-option--disabled" : undefined]
              .filter(Boolean)
              .join(" ")}
            tabIndex={item.disabled ? -1 : 0}
            onClick={() => selectItem(item)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                selectItem(item)
              }
            }}
          >
            <span
              aria-hidden="true"
              data-selected={isSelected || undefined}
              className={[
                "lq-pop-up-button-checkmark",
                isSelected ? "lq-pop-up-button-checkmark--selected" : "lq-pop-up-button-checkmark--hidden",
              ].join(" ")}
            >
              ✓
            </span>
            <span className="lq-pop-up-button-option-label">{item.label}</span>
          </div>
        )
      }
      // menu item (action/split)
      return (
        <div
          key={item.value}
          role="menuitem"
          aria-disabled={item.disabled ? "true" : undefined}
          data-role={item.role}
          className={[
            "lq-pop-up-button-menuitem",
            item.disabled ? "lq-pop-up-button-menuitem--disabled" : undefined,
            item.role === "destructive" ? "lq-pop-up-button-menuitem--destructive" : undefined,
          ]
            .filter(Boolean)
            .join(" ")}
          tabIndex={item.disabled ? -1 : 0}
          onClick={() => activateItem(item)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              activateItem(item)
            }
          }}
        >
          {item.label}
        </div>
      )
    })

  const rootClasses = ["lq-pop-up-button", className].filter(Boolean).join(" ")

  return (
    <div
      ref={forwardedRef as Ref<HTMLDivElement>}
      data-testid="pop-up-button-root"
      data-variant={variant}
      data-tint={tint}
      data-disabled={disabled || undefined}
      data-state={open ? "open" : "idle"}
      aria-disabled={disabled ? "true" : undefined}
      className={rootClasses}
    >
      <Popover open={open} defaultOpen={defaultOpen} onOpenChange={handleOpenChange}>
        {isSplit ? (
          <>
            {/* Primary action button — fires onPrimaryAction directly */}
            <button
              type="button"
              disabled={disabled}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledby}
              data-value={selectedValue}
              className="lq-pop-up-button-trigger lq-pop-up-button-trigger--primary"
              onClick={() => {
                if (!disabled) onPrimaryAction?.()
              }}
            >
              {icon && (
                <span className="lq-pop-up-button-trigger-icon" aria-hidden="true">
                  {icon}
                </span>
              )}
              <span className="lq-pop-up-button-label">{label}</span>
            </button>
            {/* Disclosure button — opens the menu panel */}
            <Popover.Trigger
              ref={triggerRef}
              aria-label="Show menu"
              aria-haspopup="menu"
              disabled={disabled}
              className="lq-pop-up-button-trigger lq-pop-up-button-disclosure"
              onKeyDown={onTriggerKeyDown}
            >
              <span aria-hidden="true" className="lq-pop-up-button-chevron">
                ⌃⌄
              </span>
            </Popover.Trigger>
          </>
        ) : (
          <Popover.Trigger
            ref={triggerRef}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-haspopup={hasPopup}
            disabled={disabled}
            data-value={selectedValue}
            className="lq-pop-up-button-trigger"
            onKeyDown={onTriggerKeyDown}
          >
            {icon && (
              <span className="lq-pop-up-button-trigger-icon" aria-hidden="true">
                {icon}
              </span>
            )}
            <span className="lq-pop-up-button-label">
              {label !== undefined
                ? label
                : isSelection
                  ? (items.find((i) => i.value === selectedValue)?.label ?? selectedValue)
                  : null}
            </span>
            <span aria-hidden="true" className="lq-pop-up-button-chevron">
              ⌃⌄
            </span>
          </Popover.Trigger>
        )}

        <Popover.Content
          material="frosted"
          role={panelRole}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          className="lq-pop-up-button-panel lq-glass"
        >
          <div className="lq-pop-up-button-list">{renderPanelItems()}</div>
        </Popover.Content>
      </Popover>
    </div>
  )
}
