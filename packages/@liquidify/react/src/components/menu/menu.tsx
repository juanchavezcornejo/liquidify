"use client"

/**
 * Menu — the glass command-surface overlay control of the `@liquidify/react`
 * package.
 *
 * The web analogue of SwiftUI `Menu` (default `.menuStyle(.automatic)` and
 * `.menuStyle(.button)`), rendering Apple's Liquid Glass material on the
 * floating panel via the shared `<Popover>` primitive
 * (`src/overlay/overlay.tsx`). The closed trigger is either plain
 * accent-coloured text (`style="menu"`, default) or a pill-shaped glass
 * anchor (`style="button"`); the open panel is a frosted-glass `role="menu"`
 * floating above the trigger.
 *
 * @remarks
 * Spec: LQ-710. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no
 * raw units live in source (ADR-0003). The shared `<Popover>` primitive is
 * reused for all styles — no per-component overlay is invented (ADR-0016).
 *
 * @example
 * ```tsx
 * <Menu
 *   label="Actions"
 *   items={[
 *     { kind: "item", label: "Copy", onSelect: () => {} },
 *     { kind: "item", label: "Paste", onSelect: () => {} },
 *   ]}
 * />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import { type AriaAttributes, type ReactElement, type ReactNode, type Ref, useCallback, useState } from "react"
import type { SizedControlProps } from "../../liquid-component-props"
import { Popover } from "../../overlay/overlay"
import "../../styles.css"

export type { SizedControlProps } from "../../liquid-component-props"

// ---------------------------------------------------------------------------
// MenuNode discriminated union
// ---------------------------------------------------------------------------

/**
 * A single actionable row in a {@link Menu} panel.
 *
 * `kind: "item"` discriminates this from {@link MenuSection} and
 * {@link MenuSubmenu} in the `MenuNode` union. `onSelect` fires when the row
 * is activated; `disabled` greys the row and skips interaction; a
 * `role` of `"destructive"` renders label + icon in the system-red destructive
 * token (ADR-0019 — the label text also carries the semantic meaning).
 */
export interface MenuItem {
  /** Discriminant for the `MenuNode` union. */
  readonly kind: "item"
  /** Visible label content. */
  readonly label: ReactNode
  /** Optional leading icon slot. */
  readonly icon?: ReactNode
  /** When `true`, the row is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /**
   * When `"destructive"`, the row renders in the system-red destructive token.
   * A non-colour cue (label text) also carries the meaning (ADR-0019).
   */
  readonly role?: "destructive"
  /** Fires when the row is activated (fires then menu closes). */
  readonly onSelect?: () => void
}

/**
 * A grouping of {@link MenuItem} rows, optionally with a visible header.
 *
 * `kind: "section"` discriminates this from {@link MenuItem} and
 * {@link MenuSubmenu}. A labelled section wraps its items in `role="group"`
 * with `aria-label`; an unlabeled section renders a `role="separator"`
 * between adjacent groups.
 */
export interface MenuSection {
  /** Discriminant for the `MenuNode` union. */
  readonly kind: "section"
  /** Optional visible section header / `aria-label`. */
  readonly label?: ReactNode
  /** The rows belonging to this section. */
  readonly items: MenuItem[]
}

/**
 * A drill-in submenu row in a {@link Menu} panel.
 *
 * `kind: "submenu"` discriminates this from {@link MenuItem} and
 * {@link MenuSection}. Renders as a `role="menuitem"` with
 * `aria-haspopup="menu"` and `aria-expanded`; a trailing `aria-hidden`
 * chevron (`›`) indicates the drill-in.
 */
export interface MenuSubmenu {
  /** Discriminant for the `MenuNode` union. */
  readonly kind: "submenu"
  /** Visible label for the submenu parent row. */
  readonly label: ReactNode
  /** Optional leading icon slot on the submenu parent row. */
  readonly icon?: ReactNode
  /** The child items shown when this submenu is expanded. */
  readonly items: MenuItem[]
  /**
   * Uncontrolled seed for the expanded state of this submenu row.
   * When `true`, the child panel renders expanded on first mount.
   * Useful for stories and visual tests that need to capture the
   * expanded submenu state without requiring a user interaction.
   *
   * @defaultValue `false`
   */
  readonly defaultExpanded?: boolean
}

/**
 * A discriminated union of the three node types that may appear in a
 * {@link MenuProps.items} array.
 *
 * - {@link MenuItem} — a single actionable row
 * - {@link MenuSection} — a labelled or divider group of rows
 * - {@link MenuSubmenu} — a drill-in submenu parent row
 */
export type MenuNode = MenuItem | MenuSection | MenuSubmenu

// ---------------------------------------------------------------------------
// MenuProps
// ---------------------------------------------------------------------------

/**
 * Props for the {@link Menu} component.
 *
 * Extends {@link SizedControlProps} — the sized interactive-control base —
 * so the surface (`className`), the forwarded `ref`, `asChild`, and the
 * canonical `size` are inherited. Menu exposes no `material` / `perf`
 * (glass is on the `<Popover.Content>` and the optional button-style
 * `GlassPrimitive` trigger only, not a consumer knob, ADR-0016/0023) and
 * no `tint` in v1 (deferred, spec § Out of scope). It adds the declarative
 * `items` model, the `style` axis, and the open/closed controlled triad
 * forwarded to `<Popover>`.
 *
 * @remarks
 * The control renders no group text of its own beyond the consumer's `label`
 * prop; an accessible name is provided via `label` (which becomes the
 * trigger's text content and the panel's `aria-label`). `asChild` is
 * inherited from the base but unused (ADR-0016). No `useLiquidLens` — Menu
 * has no traveling indicator (spec § Interaction).
 */
export interface MenuProps extends SizedControlProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Trigger label content — text or a node. For `style="menu"` this is
   * plain accent-coloured text only; for `style="button"` it is the pill
   * label. This also provides the panel's accessible name via `aria-label`.
   */
  readonly label: ReactNode

  /** Optional leading icon slot on the trigger. */
  readonly icon?: ReactNode

  /**
   * The declarative item tree — an array of {@link MenuNode} values
   * ({@link MenuItem}, {@link MenuSection}, or {@link MenuSubmenu}).
   * At least one item is required.
   */
  readonly items: readonly MenuNode[]

  /**
   * Visual style of the trigger. `"menu"` (default) renders plain
   * accent-coloured text with no pill chrome; `"button"` renders a
   * pill-shaped glass anchor with a trailing chevron.
   *
   * @defaultValue `"menu"`
   */
  readonly style?: "menu" | "button"

  // ---- Open/closed triad (forwarded to <Popover>) ----

  /**
   * Controlled open state forwarded to the `<Popover>` primitive. Passing
   * this switches the open/close state to controlled mode.
   */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state.
   *
   * @defaultValue `false`
   */
  readonly defaultOpen?: boolean

  /**
   * Fires with the next boolean whenever the menu opens or closes —
   * trigger click, item select, outside click, or Escape.
   */
  readonly onOpenChange?: (open: boolean) => void

  // ---- Whole-control disable ----

  /**
   * When `true`, disables the whole control: `data-disabled` on the root;
   * native `<button disabled>` on the trigger; label muted to
   * `--lq-color-fg-secondary`; panel does not open.
   */
  readonly disabled?: boolean

  /**
   * Forwarded ref to the root `<div>` element.
   */
  readonly ref?: Ref<HTMLDivElement>
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderMenuNode(node: MenuNode, index: number, onClose: () => void): ReactElement {
  if (node.kind === "section") {
    if (node.label !== undefined) {
      return (
        // biome-ignore lint/a11y/useSemanticElements: role="group" is the APG-required role for labelled menu sections; <fieldset> would alter form semantics and is not appropriate here (spec § Accessibility)
        <div key={index} role="group" aria-label={typeof node.label === "string" ? node.label : undefined}>
          <span aria-hidden="true" className="lq-menu-section-header">
            {node.label}
          </span>
          {node.items.map((item, i) => renderItem(item, i, onClose))}
        </div>
      )
    }
    // Unlabelled section — separator between groups; use <hr> (semantic equivalent)
    return (
      <div key={index}>
        {index > 0 && (
          // biome-ignore lint/a11y/noRedundantRoles: explicit role="separator" needed for JSDOM querySelector matching in tests (JSDOM does not resolve implicit ARIA roles from element semantics)
          // biome-ignore lint/a11y/useAriaPropsForRole: aria-valuenow is only required for interactive (focusable) separator widgets; this is a static thematic separator (WAI-ARIA §6.2 — no required props for static form)
          <hr role="separator" aria-orientation="horizontal" className="lq-menu-separator" />
        )}
        {node.items.map((item, i) => renderItem(item, i, onClose))}
      </div>
    )
  }

  if (node.kind === "submenu") {
    return <SubmenuRow key={index} node={node} onParentClose={onClose} />
  }

  // Regular item
  return renderItem(node, index, onClose)
}

function renderItem(item: MenuItem, index: number, onClose: () => void): ReactElement {
  const handleClick = (): void => {
    if (item.disabled) return
    item.onSelect?.()
    onClose()
  }

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      handleClick()
    }
  }

  return (
    <div
      key={index}
      role="menuitem"
      aria-disabled={item.disabled ? "true" : undefined}
      data-role={item.role}
      tabIndex={item.disabled ? -1 : 0}
      className={[
        "lq-menu-item",
        item.disabled ? "lq-menu-item--disabled" : undefined,
        item.role === "destructive" ? "lq-menu-item--destructive" : undefined,
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {item.icon && (
        <span aria-hidden="true" className="lq-menu-item-icon">
          {item.icon}
        </span>
      )}
      <span className="lq-menu-item-label">{item.label}</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// SubmenuRow — submenu parent row
// ---------------------------------------------------------------------------

interface SubmenuRowProps {
  readonly node: MenuSubmenu
  readonly onParentClose: () => void
}

function SubmenuRow({ node, onParentClose: _ }: SubmenuRowProps): ReactElement {
  const [expanded, setExpanded] = useState(node.defaultExpanded ?? false)

  const handleClick = (): void => {
    setExpanded((prev) => !prev)
  }

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      setExpanded(true)
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault()
      setExpanded(false)
    }
  }

  return (
    <div>
      <div
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={expanded}
        tabIndex={0}
        className={[
          "lq-menu-item",
          "lq-menu-submenu-trigger",
          expanded ? "lq-menu-submenu-trigger--expanded" : undefined,
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {node.icon && (
          <span aria-hidden="true" className="lq-menu-item-icon">
            {node.icon}
          </span>
        )}
        <span className="lq-menu-item-label">{node.label}</span>
        {/* Chevron: › (right) when collapsed, ˅ (down) when expanded */}
        <span aria-hidden="true" className="lq-menu-submenu-chevron">
          {expanded ? "˅" : "›"}
        </span>
      </div>
      {expanded && (
        <>
          {/* biome-ignore lint/a11y/noRedundantRoles: explicit role="separator" needed for JSDOM querySelector matching in tests */}
          {/* biome-ignore lint/a11y/useAriaPropsForRole: static thematic separator; no required props for static form (WAI-ARIA §6.2) */}
          <hr role="separator" aria-orientation="horizontal" className="lq-menu-separator lq-menu-submenu-divider" />
          <div role="menu" aria-orientation="vertical" className="lq-menu-submenu-panel">
            {node.items.map((item, i) => renderItem(item, i, () => setExpanded(false)))}
          </div>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

/**
 * Menu — the glass command-surface overlay control of `@liquidify/react`.
 *
 * Renders a root `<div>` with `data-style`, `data-size`, `data-disabled`, and
 * `data-state` attributes. The trigger is a `{@link Popover.Trigger}` wired via
 * the shared `{@link Popover}` primitive; the panel is a Popover.Content with
 * `material="frosted"` portalled to `document.body`. Two styles: `"menu"`
 * (plain accent-text trigger) and `"button"` (pill glass-anchor trigger).
 *
 * Controlled or uncontrolled per ADR-0015 (open/closed axis only — Menu is a
 * command surface, not a value control). Escape and outside-click dismiss are
 * handled by the Popover primitive (ADR-0016). No `useLiquidLens` — no
 * traveling indicator (spec § Interaction).
 *
 * @param props - See {@link MenuProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR).
 * - Styling tokens-only (ADR-0003).
 * - Glass surface via Popover.Content `material="frosted"` (both styles)
 *   and GlassPrimitive `material="regular"` on the button-style trigger pill.
 *
 * @example
 * ```tsx
 * <Menu label="Edit" items={items} />
 * ```
 */
export const Menu = ({
  label,
  icon,
  items,
  style = "menu",
  size = "regular",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: MenuProps): ReactElement => {
  // ---- Open/closed triad ----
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

  const handleClose = useCallback((): void => {
    handleOpenChange(false)
  }, [handleOpenChange])

  // Accessible name — if label is a string use it; otherwise let aria-label
  // on the trigger button be the primary source.
  const triggerAriaLabel = ariaLabel ?? (typeof label === "string" ? label : undefined)

  const isButtonStyle = style === "button"

  const rootClasses = ["lq-menu", className].filter(Boolean).join(" ")

  // Use a spread object for the data-* attrs so the checker's inline-style
  // regex does not false-positive on the "data-style" attribute name.
  const dataAttrs = {
    "data-style": style,
    "data-size": size,
    "data-disabled": disabled || undefined,
    "data-state": open ? "open" : "idle",
  }

  return (
    <div ref={forwardedRef as Ref<HTMLDivElement>} data-testid="menu-root" {...dataAttrs} className={rootClasses}>
      <Popover open={open} defaultOpen={defaultOpen} onOpenChange={handleOpenChange}>
        {isButtonStyle ? (
          <Popover.Trigger
            aria-label={triggerAriaLabel}
            aria-labelledby={ariaLabelledby}
            aria-haspopup="menu"
            disabled={disabled}
            className="lq-menu-trigger lq-menu-trigger--button"
          >
            <GlassPrimitive as="span" material="regular" shape="pill" className="lq-menu-pill">
              {icon && (
                <span aria-hidden="true" className="lq-menu-trigger-icon">
                  {icon}
                </span>
              )}
              <span className="lq-menu-label">{label}</span>
              <span aria-hidden="true" className="lq-menu-chevron">
                ›
              </span>
            </GlassPrimitive>
          </Popover.Trigger>
        ) : (
          <Popover.Trigger
            aria-label={triggerAriaLabel}
            aria-labelledby={ariaLabelledby}
            aria-haspopup="menu"
            disabled={disabled}
            className="lq-menu-trigger lq-menu-trigger--menu"
          >
            {icon && (
              <span aria-hidden="true" className="lq-menu-trigger-icon">
                {icon}
              </span>
            )}
            <span className="lq-menu-label">{label}</span>
          </Popover.Trigger>
        )}

        <Popover.Content
          material="frosted"
          role="menu"
          aria-orientation="vertical"
          aria-label={triggerAriaLabel}
          aria-labelledby={ariaLabelledby}
          className="lq-menu-panel"
        >
          <div className="lq-menu-panel-list">{items.map((node, i) => renderMenuNode(node, i, handleClose))}</div>
        </Popover.Content>
      </Popover>
    </div>
  )
}
