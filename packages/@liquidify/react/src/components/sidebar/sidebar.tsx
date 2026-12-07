"use client"

import { useGlass } from "@liquidify/glass"
import {
  type AriaAttributes,
  Children,
  type CSSProperties,
  createContext,
  Fragment,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react"
import { Icon } from "../../icon"
import type { ControlProps, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
import { ariaDataProps } from "../../shared/passthrough"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

/** Single-selection sidebar. Hosts own responsive column visibility and width. */
export interface SidebarProps
  extends TintableControlProps<HTMLElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Selects whether the entire sidebar scrolls or its header and footer stay in place.
   * @defaultValue "content"
   */
  readonly scrollArea?: "content" | "sidebar"
  /**
   * Sets the accent color of the sidebar.
   * @defaultValue "accent"
   */
  readonly tint?: LiquidTintValue
  /** Navigation content and optional direct Header/Footer slots. @defaultValue undefined */
  readonly children?: ReactNode
  /** Controlled selected identity; null explicitly means no selection. @defaultValue undefined */
  readonly value?: string | null
  /** Initial uncontrolled selection. @defaultValue null */
  readonly defaultValue?: string | null
  /** Requests the next selection in either mode; unchanged requests are suppressed. @defaultValue undefined */
  readonly onChange?: (value: string | null) => void
  /** Native root id. @defaultValue undefined */
  readonly id?: string
  /** Text direction, inherited from the host when omitted. @defaultValue undefined */
  readonly dir?: "ltr" | "rtl" | "auto"
}

/** Fixed content preceding the independently scrollable navigation body. */
export interface SidebarHeaderProps extends ControlProps<HTMLDivElement> {
  /**
   * Keep the header visible while the full sidebar scrolls.
   * @defaultValue false
   */
  readonly sticky?: boolean
  /** Caller-owned content, including search or account controls. @defaultValue undefined */
  readonly children?: ReactNode
}

/** Fixed content following the independently scrollable navigation body. */
export interface SidebarFooterProps extends ControlProps<HTMLDivElement> {
  /**
   * Provides the visible footer content.
   * @remarks children role: `content`.
   * @defaultValue undefined
   */
  readonly children?: ReactNode
}

/** A non-collapsible, accessibly labeled group of navigation rows. */
export interface SidebarSectionProps extends ControlProps<HTMLElement> {
  /** Visible section label. */
  readonly label: ReactNode
  /** Typography overrides for string/number labels. @defaultValue undefined */
  readonly labelProps?: LabelProps
  /** Grouped navigation content. @defaultValue undefined */
  readonly children?: ReactNode
}

/** An independent disclosure; expansion never changes the selected destination. */
export interface SidebarGroupProps extends ControlProps<HTMLDivElement> {
  /** Required accessible name for the disclosure Button, including its visible label. */
  readonly "aria-label": string
  /** Visible disclosure label. */
  readonly label: ReactNode
  /** Optional decorative leading icon. @defaultValue undefined */
  readonly icon?: ReactNode
  /** Typography overrides for string/number labels. @defaultValue undefined */
  readonly labelProps?: LabelProps
  /** Nested content stays mounted while hidden, preserving local state. @defaultValue undefined */
  readonly children?: ReactNode
  /**
   * Sets expansion in controlled mode. Omit it to manage expansion internally from defaultExpanded.
   * @defaultValue undefined
   */
  readonly expanded?: boolean
  /** Initial uncontrolled expansion. @defaultValue false */
  readonly defaultExpanded?: boolean
  /** Requests the next expanded state in either mode. @defaultValue undefined */
  readonly onExpandedChange?: (expanded: boolean) => void
}

interface SidebarItemContentProps {
  /** Stable selection identity independent of label or destination. */
  readonly value: string
  /**
   * Provides the visible item label and its accessible name.
   * @remarks children role: `label`.
   */
  readonly children: ReactNode
  /** Optional decorative leading icon. @defaultValue undefined */
  readonly icon?: ReactNode
  /** Typography overrides for string/number labels. @defaultValue undefined */
  readonly labelProps?: LabelProps
  /**
   * Prevents selection and activation. Buttons use native disabled; disabled
   * anchors retain their href and tab stop, expose aria-disabled, and suppress
   * navigation (the library's focusable disabled-link contract).
   * @defaultValue false
   */
  readonly disabled?: boolean
}

/** A navigation destination with a concrete anchor ref. */
export interface SidebarLinkItemProps extends ControlProps<HTMLAnchorElement>, SidebarItemContentProps {
  /** Native destination; no router dependency or intercepted navigation. */
  readonly href: string
  /** Native browsing context; non-self targets do not change local selection. @defaultValue undefined */
  readonly target?: string
  /**
   * Sets the link relationship. Links targeting _blank append noopener and noreferrer to any supplied tokens, including on disabled links. Other links forward the supplied value.
   * @defaultValue - Link targeting "_blank" (ASCII case-insensitive) → "noopener noreferrer"
   * - Other link targets → omitted
   * - Selection button → unavailable
   */
  readonly rel?: string
}

/** A selection row with a concrete native button ref. */
export interface SidebarSelectionItemProps extends ControlProps<HTMLButtonElement>, SidebarItemContentProps {
  /** Required accessible name for the selection Button, including its visible label. */
  readonly "aria-label": string
  /** Omit for a selection button. @defaultValue undefined */
  readonly href?: never
  /** Browsing contexts belong to link rows only. @defaultValue undefined */
  readonly target?: never
  /**
   * Applies to links. Selection buttons omit the rel attribute.
   * @defaultValue - Link targeting "_blank" (ASCII case-insensitive) → "noopener noreferrer"
   * - Other link targets → omitted
   * - Selection button → unavailable
   */
  readonly rel?: never
}

/** Native root and ref types follow the href discriminant. */
export type SidebarItemProps = SidebarLinkItemProps | SidebarSelectionItemProps

interface SelectionContext {
  readonly value: string | null
  readonly select: (value: string | null) => void
}

const SidebarContext = /* @__PURE__ */ createContext<SelectionContext | null>(null)
const DepthContext = /* @__PURE__ */ createContext(0)

function useSidebar(): SelectionContext {
  const context = useContext(SidebarContext)
  if (!context) throw new Error("Sidebar components must be rendered inside Sidebar.")
  return context
}

const classes = (...values: (string | undefined)[]): string => values.filter(Boolean).join(" ")

// Layout is calculated using existing spacing tokens only. Every row owns its
// indent, so selection fills the complete column rather than an inset subtree.
function indentAttributes(depth: number): { style: CSSProperties } {
  const indent =
    depth === 0
      ? "calc(var(--lq-space-12) - var(--lq-space-12))"
      : `calc(${Array.from({ length: depth }, () => "var(--lq-space-12)").join(" + ")})`
  return { style: { "--lq-sidebar-indent": indent } as CSSProperties }
}

/** Optional fixed header; place directly inside Sidebar (fragments supported). */
export function SidebarHeader({ children, sticky = false, className, ref, ...rest }: SidebarHeaderProps): ReactElement {
  return (
    <div
      {...ariaDataProps(rest)}
      ref={ref}
      data-sticky={sticky || undefined}
      className={classes("lq-sidebar-header", className)}
    >
      {children}
    </div>
  )
}

/** Optional fixed footer; place directly inside Sidebar (fragments supported). */
export function SidebarFooter({ children, className, ref, ...rest }: SidebarFooterProps): ReactElement {
  return (
    <div {...ariaDataProps(rest)} ref={ref} className={classes("lq-sidebar-footer", className)}>
      {children}
    </div>
  )
}

/** Static Section grouping, without disclosure behavior or selection state. */
export function SidebarSection({
  label,
  labelProps,
  children,
  className,
  ref,
  ...rest
}: SidebarSectionProps): ReactElement {
  useSidebar()
  const labelId = useId()
  return (
    <section
      {...ariaDataProps(rest)}
      ref={ref}
      className={classes("lq-sidebar-section", className)}
      aria-labelledby={labelId}
    >
      <div id={labelId} className="lq-sidebar-section-label">
        <TextLabel variant="caption" weight="semibold" color="secondary" {...labelProps}>
          {label}
        </TextLabel>
      </div>
      <div className="lq-sidebar-section-content">{children}</div>
    </section>
  )
}

/** Disclosure rows use the library Button and preserve nested state on collapse. */
export function SidebarGroup({
  label,
  "aria-label": ariaLabel,
  icon,
  labelProps,
  children,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  className,
  ref,
  ...rest
}: SidebarGroupProps): ReactElement {
  useSidebar()
  const depth = useContext(DepthContext)
  const contentId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [isExpanded, setExpanded] = useControllableState({
    value: expanded,
    defaultValue: defaultExpanded,
    onChange: onExpandedChange,
    componentName: "Sidebar.Group",
    propName: "expanded",
  })
  useLayoutEffect(() => {
    const content = contentRef.current
    if (!isExpanded && content?.contains(content.ownerDocument.activeElement)) triggerRef.current?.focus()
  }, [isExpanded])

  return (
    <div
      {...ariaDataProps(rest)}
      {...indentAttributes(depth)}
      ref={ref}
      className={classes("lq-sidebar-group", className)}
      data-expanded={isExpanded}
    >
      <Button
        aria-label={ariaLabel}
        ref={triggerRef}
        variant="plain"
        className="lq-sidebar-row lq-sidebar-group-trigger"
        data-nested={depth > 0}
        aria-expanded={isExpanded}
        aria-controls={contentId}
        onClick={() => setExpanded(!isExpanded)}
      >
        <span className="lq-sidebar-disclosure" aria-hidden="true">
          <Icon name="chevron-right" />
        </span>
        {icon != null && (
          <span className="lq-sidebar-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="lq-sidebar-label">
          <TextLabel variant="body" color="inherit" {...labelProps}>
            {label}
          </TextLabel>
        </span>
      </Button>
      <div id={contentId} ref={contentRef} className="lq-sidebar-group-content" hidden={!isExpanded}>
        <DepthContext value={depth + 1}>{children}</DepthContext>
      </div>
    </div>
  )
}

/** A native destination or selection row; modified link clicks remain native. */
export function SidebarItem(props: SidebarItemProps): ReactElement {
  const { value, children, icon, labelProps, disabled = false, className, ...rest } = props
  const targetKeyword = props.target?.replace(/[A-Z]/g, (letter) => letter.toLowerCase())
  const { value: selectedValue, select } = useSidebar()
  const depth = useContext(DepthContext)
  const selected = selectedValue === value
  const rowProps = {
    ...ariaDataProps(rest),
    className: classes("lq-sidebar-row", "lq-sidebar-item", className),
    "data-selected": selected,
    "data-disabled": disabled || undefined,
    "data-nested": depth > 0,
  }
  const content = (
    <>
      <span className="lq-sidebar-disclosure" aria-hidden="true" />
      {icon != null && (
        <span className="lq-sidebar-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="lq-sidebar-label">
        <TextLabel variant="body" color="inherit" {...labelProps}>
          {children}
        </TextLabel>
      </span>
    </>
  )

  const onLinkClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (disabled) {
      event.preventDefault()
      return
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (targetKeyword && targetKeyword !== "_self")
    )
      return
    select(value)
  }

  return (
    <div className="lq-sidebar-item-container" {...indentAttributes(depth)}>
      {props.href !== undefined ? (
        <a
          {...rowProps}
          ref={props.ref}
          href={props.href}
          target={props.target}
          rel={targetKeyword === "_blank" ? `${props.rel ?? ""} noopener noreferrer`.trim() : props.rel}
          aria-current={selected ? "page" : undefined}
          aria-disabled={disabled || undefined}
          onClick={onLinkClick}
          onAuxClick={(event) => {
            if (disabled) event.preventDefault()
          }}
        >
          {content}
        </a>
      ) : (
        <Button
          {...rowProps}
          aria-label={props["aria-label"]}
          ref={props.ref}
          variant="plain"
          disabled={disabled}
          aria-current={selected ? "true" : undefined}
          onClick={() => select(value)}
        >
          {content}
        </Button>
      )}
    </div>
  )
}

// Partition named slots without cloning children or inspecting router content.
// Fragments are transparent, while custom components remain opaque composition.
function partitionSlots(children: ReactNode): { header: ReactNode[]; body: ReactNode[]; footer: ReactNode[] } {
  const slots: { header: ReactNode[]; body: ReactNode[]; footer: ReactNode[] } = { header: [], body: [], footer: [] }
  const visit = (nodes: ReactNode, parentKey = ""): void => {
    for (const [index, node] of Children.toArray(nodes).entries()) {
      const key = `${parentKey}/${isValidElement(node) ? node.key : index}`
      if (isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment) visit(node.props.children, key)
      else {
        // Preserve each original element and its ref. The fragment carries the
        // complete key path so siblings from distinct fragments cannot collide.
        const child = <Fragment key={key}>{node}</Fragment>
        if (isValidElement(node) && node.type === SidebarHeader) slots.header.push(child)
        else if (isValidElement(node) && node.type === SidebarFooter) slots.footer.push(child)
        else slots.body.push(child)
      }
    }
  }
  visit(children)
  return slots
}

export function SidebarRoot({
  children,
  scrollArea = "content",
  value,
  defaultValue = null,
  onChange,
  tint = "accent",
  className,
  ref,
  id,
  dir,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...rest
}: SidebarProps): ReactElement {
  const [selection, select] = useControllableState<string | null>({
    value,
    defaultValue,
    onChange,
    componentName: "Sidebar",
    propName: "value",
  })
  const [root, rootRef] = useForwardedRef(ref)
  const slots = useMemo(() => partitionSlots(children), [children])
  // Clip rows beneath a transparent sticky header without adding an opaque
  // surface over the sidebar's glass or moving its outer scrollbar.
  useLayoutEffect(() => {
    const element = root.current
    if (!element || scrollArea !== "sidebar" || slots.header.length === 0) return
    const header = element.querySelector<HTMLElement>(":scope > .lq-sidebar-header[data-sticky]")
    const content = element.querySelector<HTMLElement>(":scope > .lq-sidebar-content")
    if (!header || !content) return
    const update = () => {
      const overlap = Math.max(0, header.getBoundingClientRect().bottom - content.getBoundingClientRect().top)
      content.style.setProperty("--lq-sidebar-content-clip-top", `${overlap}px`)
    }
    const observer = new ResizeObserver(update)
    observer.observe(element)
    observer.observe(header)
    observer.observe(content)
    element.addEventListener("scroll", update, { passive: true })
    update()
    return () => {
      observer.disconnect()
      element.removeEventListener("scroll", update)
      content.style.removeProperty("--lq-sidebar-content-clip-top")
    }
  }, [root, scrollArea, slots.header])
  const context = useMemo(() => ({ value: selection, select }), [selection, select])
  const { props: glassProps } = useGlass()
  const { className: glassClassName, ...glassAttrs } = glassProps
  return (
    <SidebarContext value={context}>
      <DepthContext value={0}>
        <nav
          {...glassAttrs}
          {...ariaDataProps(rest)}
          ref={rootRef}
          id={id}
          dir={dir}
          className={classes("lq-sidebar", glassClassName, className)}
          data-tint={tint}
          data-scroll-area={scrollArea}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
        >
          {slots.header}
          <div className="lq-sidebar-content">{slots.body}</div>
          {slots.footer}
        </nav>
      </DepthContext>
    </SidebarContext>
  )
}

/**
 * Single-selection navigation, composed from Section, Group and Item.
 *
 * @example
 * ```tsx
 * <Sidebar aria-label="Library" defaultValue="all">
 *   <Sidebar.Section label="Library"><Sidebar.Item aria-label="All items" value="all">All items</Sidebar.Item></Sidebar.Section>
 * </Sidebar>
 * ```
 */
export const Sidebar = /* @__PURE__ */ Object.assign(SidebarRoot, {
  Header: SidebarHeader,
  Footer: SidebarFooter,
  Section: SidebarSection,
  Group: SidebarGroup,
  Item: SidebarItem,
})
