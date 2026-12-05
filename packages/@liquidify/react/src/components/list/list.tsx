"use client"

import { useGlass } from "@liquidify/glass"
import {
  type AriaAttributes,
  Children,
  createContext,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
} from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { SolidPrimitive } from "../../shared/solid-primitive"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"

interface ListBaseProps extends ControlProps<HTMLDivElement>, AriaAttributes {
  /** Sections in display order. children role: `items`. */
  readonly children: ReactNode
  /**
   * Sets the element identifier for links and accessibility relationships.
   */
  readonly id?: string
}

interface ListDisplayProps extends ListBaseProps {
  /**
   * Enables single selection or groups independent rows.
   * @defaultValue "none"
   */
  readonly selectionMode?: "none"
  readonly value?: never
  readonly defaultValue?: never
  readonly onChange?: never
}

interface ListSingleSelectionProps extends ListBaseProps {
  /** Enable native radio selection across all sections. */
  readonly selectionMode: "single"
  /** Controlled selection. `null` means nothing is selected. */
  readonly value?: string | null
  /**
   * Seeds the selected row in uncontrolled single-selection mode. A controlled value takes precedence.
   * @defaultValue - Uncontrolled single selection → null
   * - Controlled single selection → unused
   * - Independent rows → unavailable
   */
  readonly defaultValue?: string | null
  /** Called once when an enabled option changes the selection. */
  readonly onChange?: (value: string) => void
}

/** Inset grouped rows for navigation, actions, and single selection. */
export type ListProps = ListDisplayProps | ListSingleSelectionProps

/** A rounded group of rows with optional context outside the surface. */
export interface ListSectionProps extends ControlProps<HTMLDivElement>, AriaAttributes {
  /**
   * Names the section’s list of rows. An explicit reference replaces the header association.
   * @defaultValue - With a section header → header ID
   * - Without a section header → unset
   */
  "aria-labelledby"?: AriaAttributes["aria-labelledby"]
  /**
   * Describes the section’s list of rows. An explicit reference replaces the footer association.
   * @defaultValue - With a section footer → footer ID
   * - Without a section footer → unset
   */
  "aria-describedby"?: AriaAttributes["aria-describedby"]
  /** Optional heading; bare text uses GroupBox's heading typography. */
  readonly header?: ReactNode
  /**
   * Places supporting content below this section’s rows.
   */
  readonly footer?: ReactNode
  /**
   * Adjusts the typography of the section heading.
   */
  readonly labelProps?: LabelProps
  /** Token typography overrides for a primitive footer; rich nodes keep their own typography. */
  readonly footerProps?: LabelProps
  /**
   * Lists the section’s Item children in display order.
   * @remarks children role: `items`.
   */
  readonly children: ReactNode
}

interface ItemContentProps extends AriaAttributes {
  /** Primary leading text. No children; content is supplied through named slots. */
  readonly label: ReactNode
  /** Secondary trailing value. Supply non-interactive content only. */
  readonly detail?: ReactNode
  /**
   * Places a decorative icon before the item label.
   */
  readonly leadingIcon?: ReactNode
  /**
   * Adjusts the typography of the row’s text label.
   */
  readonly labelProps?: LabelProps
  /**
   * Adjusts the typography of a text detail.
   */
  readonly detailProps?: LabelProps
  /**
   * Sets the element identifier for links and accessibility relationships.
   */
  readonly id?: string
  /**
   * Sets the language of the row’s content.
   */
  readonly lang?: string
}

/** A native anchor. Modifier clicks and browser link actions remain available. */
export interface ListNavigationItemProps extends ItemContentProps, ControlProps<HTMLAnchorElement> {
  /**
   * Makes the row a link to this destination.
   */
  readonly href: string
  /**
   * Selects the browsing context for the link destination.
   */
  readonly target?: "_self" | "_blank" | "_parent" | "_top"
  /**
   * Prevents activation of this link, button or selection option.
   * @defaultValue false
   */
  readonly disabled?: boolean
  /**
   * Displays a decorative chevron indicating that the row leads to another view.
   * @defaultValue false
   */
  readonly disclosure?: boolean
  readonly value?: never
  /** Low-level native passthrough; use for router integration and cancellation. */
  readonly onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}

/** A native button, including a row that opens a deeper settings screen. */
export interface ListActionItemProps extends ItemContentProps, ControlProps<HTMLButtonElement> {
  /**
   * Prevents activation of this link, button or selection option.
   * @defaultValue false
   */
  readonly disabled?: boolean
  /**
   * Displays a decorative chevron indicating that the row leads to another view.
   * @defaultValue false
   */
  readonly disclosure?: boolean
  readonly href?: never
  readonly value?: never
  readonly target?: never
  /** Runs once when the action row is activated. */
  readonly onClick: (event: MouseEvent<HTMLButtonElement>) => void
}

/** A native radio option inside a List with selectionMode="single". */
export interface ListSelectionItemProps extends ItemContentProps, ControlProps<HTMLInputElement> {
  /**
   * Identifies this row in a single-selection list.
   */
  readonly value: string
  /**
   * Prevents activation of this link, button or selection option.
   * @defaultValue false
   */
  readonly disabled?: boolean
  readonly href?: never
  readonly onClick?: never
  readonly target?: never
  readonly disclosure?: never
}

/** A read-only row, excluded from the tab sequence. */
export interface ListStaticItemProps extends ItemContentProps, ControlProps<HTMLLIElement> {
  readonly href?: never
  readonly onClick?: never
  readonly value?: never
  readonly target?: never
  readonly disclosure?: never
  readonly disabled?: never
}

export type ListItemProps = ListNavigationItemProps | ListActionItemProps | ListSelectionItemProps | ListStaticItemProps

interface SelectionContext {
  readonly name: string
  readonly value: string | null
  readonly select: (value: string) => void
}

const Selection = /* @__PURE__ */ createContext<SelectionContext | null>(null)

function validateItems(children: ReactNode, component: unknown, owner: string) {
  if (
    process.env.NODE_ENV !== "production" &&
    Children.toArray(children).some((child) => !isValidElement(child) || child.type !== component)
  ) {
    const { error: report } = console
    report(
      `[${owner}] Use direct ${owner === "List" ? "List.Section" : "List.Item"} children. Arrays and conditional items are supported; wrappers and fragments are not.`,
    )
  }
}

const hasContent = (node: ReactNode) => node != null && node !== false && node !== true && node !== ""

export const Item = /* @__PURE__ */ (() => {
  function ListItem(props: ListNavigationItemProps): ReactElement
  function ListItem(props: ListActionItemProps): ReactElement
  function ListItem(props: ListSelectionItemProps): ReactElement
  function ListItem(props: ListStaticItemProps): ReactElement
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  function ListItem(props: ListItemProps): ReactElement {
    const selection = useContext(Selection)
    const {
      label,
      detail,
      leadingIcon,
      labelProps,
      detailProps,
      className,
      ref,
      id,
      lang,
      href,
      target,
      value,
      onClick,
      disabled = false,
      disclosure = false,
      ...aria
    } = props
    const selectable = value !== undefined
    const selected = selectable && selection?.value === value
    if (selectable && !selection) throw new Error('List.Item with a value requires List selectionMode="single".')
    const content = (
      <>
        {hasContent(leadingIcon) && (
          <span className="lq-list-leading" aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <span className="lq-list-label">
          <TextLabel variant="body" color="primary" wrap="breakWord" {...labelProps}>
            {label}
          </TextLabel>
        </span>
        {hasContent(detail) && (
          <span className="lq-list-detail">
            <TextLabel variant="body" color="secondary" wrap="breakWord" {...detailProps}>
              {detail}
            </TextLabel>
          </span>
        )}
        {selectable ? (
          <span className="lq-list-checkmark" data-selected={selected || undefined} aria-hidden="true">
            <Icon name="checkmark" tint="accent" />
          </span>
        ) : (
          disclosure && (
            <span className="lq-list-disclosure" aria-hidden="true">
              <Icon name="chevron-right" size="small" />
            </span>
          )
        )}
      </>
    )
    const rowClass = ["lq-list-item", className].filter(Boolean).join(" ")
    if (href !== undefined) {
      return (
        <li className={rowClass} data-disabled={disabled || undefined}>
          <a
            {...aria}
            id={id}
            lang={lang}
            ref={ref as ListNavigationItemProps["ref"]}
            className="lq-list-control"
            href={href}
            target={target}
            rel={target === "_blank" ? "noopener noreferrer" : undefined}
            aria-disabled={disabled || undefined}
            onAuxClick={(event) => {
              if (disabled) event.preventDefault()
            }}
            onClick={(event) => {
              if (disabled) {
                event.preventDefault()
                return
              }
              ;(onClick as ListNavigationItemProps["onClick"])?.(event)
            }}
          >
            {content}
          </a>
        </li>
      )
    }
    if (onClick !== undefined) {
      return (
        <li className={rowClass} data-disabled={disabled || undefined}>
          <button
            {...aria}
            id={id}
            lang={lang}
            ref={ref as ListActionItemProps["ref"]}
            type="button"
            className="lq-list-control"
            disabled={disabled}
            onClick={(event) => {
              if (disabled) return
              ;(onClick as ListActionItemProps["onClick"])?.(event)
            }}
          >
            {content}
          </button>
        </li>
      )
    }
    if (selectable && selection) {
      return (
        <li className={rowClass} data-disabled={disabled || undefined} data-selectable="true">
          <label className="lq-list-control" lang={lang}>
            <input
              {...aria}
              id={id}
              ref={ref as ListSelectionItemProps["ref"]}
              className="lq-list-radio"
              type="radio"
              name={selection.name}
              value={value}
              checked={selected}
              disabled={disabled}
              onChange={() => {
                if (!disabled) selection.select(value)
              }}
            />
            {content}
          </label>
        </li>
      )
    }
    return (
      <li {...aria} id={id} lang={lang} ref={ref as ListStaticItemProps["ref"]} className={rowClass}>
        <div className="lq-list-control">{content}</div>
      </li>
    )
  }
  ListItem.displayName = "List.Item"
  return ListItem
})()

export const Section = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const Section = ({
    header,
    footer,
    labelProps,
    footerProps,
    children,
    className,
    ref,
    ...aria
  }: ListSectionProps): ReactElement => {
    const id = useId()
    const hasHeader = hasContent(header)
    const hasFooter = hasContent(footer)
    validateItems(children, Item, "List.Section")
    return (
      <div ref={ref} className={["lq-list-section", className].filter(Boolean).join(" ")}>
        {hasHeader && (
          <div id={`${id}-header`} className="lq-list-header">
            <TextLabel variant="headline" weight="semibold" color="secondary" {...labelProps}>
              {header}
            </TextLabel>
          </div>
        )}
        <SolidPrimitive
          as="ul"
          role="list"
          className="lq-list-rows"
          aria-labelledby={hasHeader ? `${id}-header` : undefined}
          aria-describedby={hasFooter ? `${id}-footer` : undefined}
          {...aria}
        >
          {children}
        </SolidPrimitive>
        {hasFooter && (
          <div id={`${id}-footer`} className="lq-list-footer">
            <TextLabel variant="footnote" color="secondary" {...footerProps}>
              {footer}
            </TextLabel>
          </div>
        )}
      </div>
    )
  }
  Section.displayName = "List.Section"
  return Section
})()

export const ListRoot = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const ListRoot = ({
    children,
    selectionMode = "none",
    value,
    defaultValue,
    onChange,
    className,
    ref,
    ...aria
  }: ListProps): ReactElement => {
    // Match GroupBox's engine seam; the surface stays opaque and applies no glass props.
    useGlass({ material: "clear", perf: "low" })
    const name = useId()
    const [selected, setSelected] = useControllableState<string | null>({
      value,
      defaultValue: defaultValue ?? null,
      onChange: (next) => {
        if (next !== null) onChange?.(next)
      },
      componentName: "List",
      propName: "value",
    })
    validateItems(children, Section, "List")
    return (
      <Selection.Provider value={selectionMode === "single" ? { name, value: selected, select: setSelected } : null}>
        {/* A mixed navigation list is a group of semantic lists; single selection names the shared radio group. */}
        <div
          {...aria}
          ref={ref}
          role={selectionMode === "single" ? "radiogroup" : "group"}
          className={["lq-list", className].filter(Boolean).join(" ")}
        >
          {children}
        </div>
      </Selection.Provider>
    )
  }
  ListRoot.displayName = "List"
  return ListRoot
})()

/** Apple-style inset grouped lists. Screen navigation and scrolling belong to the host. */
export const List = /* @__PURE__ */ Object.assign(ListRoot, { Section, Item })
