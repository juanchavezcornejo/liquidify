"use client"

import { GlassPrimitive } from "@liquidify/glass"
import { type ComponentPropsWithRef, type ReactNode, useEffect, useId, useLayoutEffect, useRef } from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { AdaptiveLayoutProvider } from "../../shared/adaptive-layout-context"
import { requireText } from "../../shared/consumer-text"
import type { ExclusiveState } from "../../shared/exclusive-state"
import { useForwardedRef } from "../../shared/merge-refs"
import { Overlay } from "../../shared/overlay"
import { useNavigationSplitMeasurements } from "../../shared/use-navigation-split-measurements"
import {
  type AdaptiveBarOptionsBase,
  type NavigationSplitViewColumn,
  type NavigationSplitViewController,
  type UseNavigationSplitViewOptionsBase,
  useNavigationSplitView,
} from "../../shared/use-navigation-split-view"
import { AppBar } from "../app-bar/app-bar"
import type { BarLayoutSlots, LayoutSpacing } from "../bar-layout/bar-layout"
import { Button } from "../button/button"
import { MinimizableBarRegion } from "../minimizable-bar-region/minimizable-bar-region"
import { Text } from "../text/text"

interface NavigationSplitViewBarOptionsBase
  extends Omit<BarLayoutSlots, "start" | "center" | "end" | "sidebar">,
    AdaptiveBarOptionsBase {
  /** Leading bar slot. @defaultValue undefined */
  readonly start?: NavigationSplitViewSlot
  /** Center bar slot. @defaultValue undefined */
  readonly center?: NavigationSplitViewSlot
  /** Trailing bar slot. @defaultValue undefined */
  readonly end?: NavigationSplitViewSlot
  /** Custom sidebar content. @defaultValue undefined */
  readonly sidebar?: NavigationSplitViewSlot
  /** Native bar header attributes. @defaultValue undefined */
  readonly props?: ComponentPropsWithRef<"header">
}

export type NavigationSplitViewBarOptions = ExclusiveState<NavigationSplitViewBarOptionsBase, "state", "defaultState">

export type NavigationSplitViewSlot = ReactNode | ((controller: NavigationSplitViewController) => ReactNode)

interface NavigationSplitViewBaseProps
  extends ControlProps<HTMLDivElement>,
    Omit<
      ComponentPropsWithRef<"div">,
      "children" | "className" | "ref" | "style" | "onChange" | "defaultValue" | "content"
    >,
    Pick<
      UseNavigationSplitViewOptionsBase,
      | "scrollBehavior"
      | "value"
      | "defaultValue"
      | "onChange"
      | "onPresentationChange"
      | "preferredCompactColumn"
      | "defaultPreferredCompactColumn"
      | "onPreferredCompactColumnChange"
      | "compactOpen"
      | "defaultCompactOpen"
      | "onCompactOpenChange"
    > {
  /** Root merging is unsupported for this multi-region component. @defaultValue undefined */
  readonly asChild?: never
  /** Decorative content outside the scrolling document. @defaultValue undefined */
  readonly background?: ReactNode
  /** Content for compact modal navigation. @defaultValue sidebar content */
  readonly compactSidebar?: NavigationSplitViewSlot
  /** Compact column presentation. @defaultValue "stack" */
  readonly compactPresentation?: "stack" | "modal"
  /** Optional middle navigation column. @defaultValue undefined */
  readonly content?: NavigationSplitViewSlot
  /** Optional consumer-owned name for the middle column. */
  readonly contentColumnLabel?: string
  /** Responsive split-view arrangement. @defaultValue "automatic" */
  readonly variant?: "automatic" | "balanced" | "prominentDetail"
  /** Consumer-owned compact back text, required for built-in compact stack navigation. */
  readonly backLabel?: string
  /** Token-backed preferred sidebar width. @defaultValue "regular" */
  readonly sidebarWidth?: "compact" | "regular" | "wide"
  /** Token-backed preferred middle-column width. @defaultValue "regular" */
  readonly contentWidth?: "compact" | "regular" | "wide"
  /** Consumer-owned name, required when compact modal navigation is configured. */
  readonly compactSidebarLabel?: string
  /** Consumer-owned close name, required for compact modal navigation. */
  readonly compactSidebarCloseLabel?: string
  /** Application identity in the default sidebar recipe. @defaultValue undefined */
  readonly appName?: string
  /** Title in the default top bar and detail landmark. @defaultValue undefined */
  readonly title?: string
  /** Default sidebar and compact navigation content. @defaultValue undefined */
  readonly navigation?: NavigationSplitViewSlot
  /** Custom sidebar content. @defaultValue undefined */
  readonly sidebar?: NavigationSplitViewSlot
  /** Whether a sidebar region exists. @defaultValue true when sidebar or navigation is supplied */
  readonly showSidebar?: boolean
  /** Expanded sidebar allocation. @defaultValue "inset" */
  readonly sidebarPresentation?: "inset" | "overlay"
  /** Title beside the sidebar toggle. @defaultValue undefined */
  readonly sidebarTitle?: string
  /** Custom toggle; null hides the standard control. @defaultValue undefined */
  readonly sidebarToggle?: NavigationSplitViewSlot
  /** Complete consumer-owned show/hide names, required for the standard sidebar toggle. */
  readonly sidebarToggleLabels?: { readonly show: string; readonly hide: string }
  /** Native sidebar landmark attributes. @defaultValue undefined */
  readonly sidebarProps?: ComponentPropsWithRef<"aside">
  /** Native sidebar content attributes. @defaultValue undefined */
  readonly sidebarContentProps?: ComponentPropsWithRef<"div">
  /** Document clearance owned by the shell. @defaultValue "automatic" */
  readonly contentInset?: "automatic" | "none"
  /** Native detail main attributes and handlers. @defaultValue undefined */
  readonly contentProps?: ComponentPropsWithRef<"main">
  /** Spacing between shell regions. @defaultValue "regular" */
  readonly separation?: LayoutSpacing
  /** Spacing inside bars. @defaultValue "compact" */
  readonly gap?: LayoutSpacing
  /** Show the default compact navigation recipe. @defaultValue true */
  readonly showCompactNavigation?: boolean
  /** Label and icon for minimized navigation. @defaultValue undefined */
  readonly compactNavigation?: {
    readonly label: string
    readonly icon?: ReactNode
    /** Required complete consumer-owned restore name, independent of the compact label. */
    readonly expandLabel: string
  }
  readonly children: NavigationSplitViewSlot
  /** Leading default top-bar content. @defaultValue undefined */
  readonly leading?: NavigationSplitViewSlot
  /** Trailing default top-bar actions. @defaultValue undefined */
  readonly actions?: NavigationSplitViewSlot
  /** Top-bar configuration; null omits the bar. @defaultValue default bar composition */
  readonly topBar?: NavigationSplitViewBarOptions | null
  /** Bottom-bar configuration; null omits the bar. @defaultValue default bar composition */
  readonly bottomBar?: NavigationSplitViewBarOptions | null
  /** Content after default sidebar destinations. @defaultValue undefined */
  readonly sidebarFooter?: NavigationSplitViewSlot
  /** Outline component regions for layout inspection. @defaultValue false */
  readonly visualDebug?: boolean
  /** Required consumer-owned skip-navigation link text. */
  readonly skipLinkLabel: string
}

/** Each state axis accepts either its controlled value or its uncontrolled seed. */
interface SplitWithoutSidebarProps extends NavigationSplitViewBaseProps {
  readonly showSidebar: false
}
interface SplitCustomToggleProps extends NavigationSplitViewBaseProps {
  readonly sidebarToggle: Exclude<NavigationSplitViewSlot, undefined>
}
interface SplitStandardToggleProps extends NavigationSplitViewBaseProps {
  readonly sidebarToggleLabels: { readonly show: string; readonly hide: string }
}
interface SplitWithoutSidebarContentProps extends NavigationSplitViewBaseProps {
  readonly showSidebar?: undefined
  readonly navigation?: undefined
  readonly sidebar?: undefined
}
type NavigationSplitViewToggleProps =
  | SplitWithoutSidebarProps
  | SplitCustomToggleProps
  | SplitStandardToggleProps
  | SplitWithoutSidebarContentProps
type NavigationSplitViewStateProps = ExclusiveState<NavigationSplitViewBaseProps, "value", "defaultValue"> &
  ExclusiveState<NavigationSplitViewBaseProps, "preferredCompactColumn", "defaultPreferredCompactColumn"> &
  ExclusiveState<NavigationSplitViewBaseProps, "compactOpen", "defaultCompactOpen">
export type NavigationSplitViewProps = NavigationSplitViewStateProps & NavigationSplitViewToggleProps

/** Keep the headless getter's native attributes while protecting AppBar's owned slot tree. */
function appBarAttributes(props: ComponentPropsWithRef<"header">) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...attributes } = props
  return attributes
}

/** Adaptive placement with caller-owned content, independent bars, and optional scroll policies. */
export function NavigationSplitView({
  background,
  compactSidebar,
  compactPresentation = "stack",
  content,
  contentColumnLabel,
  variant = "automatic",
  backLabel,
  sidebarWidth,
  contentWidth,
  compactOpen,
  defaultCompactOpen,
  onCompactOpenChange,
  preferredCompactColumn,
  defaultPreferredCompactColumn,
  onPreferredCompactColumnChange,
  compactSidebarLabel,
  compactSidebarCloseLabel,
  appName,
  title,
  navigation,
  sidebar,
  showSidebar = sidebar != null || navigation != null,
  sidebarPresentation = "inset",
  sidebarTitle,
  sidebarToggle,
  sidebarToggleLabels,
  sidebarProps,
  sidebarContentProps,
  contentProps,
  contentInset = "automatic",
  separation = "regular",
  gap = "compact",
  showCompactNavigation = true,
  compactNavigation,
  children,
  leading,
  actions,
  topBar,
  bottomBar,
  sidebarFooter,
  visualDebug = false,
  scrollBehavior = "pinned",
  value,
  defaultValue,
  onChange,
  onPresentationChange,
  skipLinkLabel,
  ref,
  className = "",
  ...rootProps
}: NavigationSplitViewProps) {
  const id = useId()
  const [root, rootRef] = useForwardedRef(ref)
  const scrollRef = useRef<HTMLElement>(null)
  const layout = useNavigationSplitView({
    rootRef: root,
    scrollRef,
    scrollBehavior,
    topBar: topBar ?? undefined,
    bottomBar: bottomBar ?? undefined,
    ...(value !== undefined ? { value } : { defaultValue }),
    onChange,
    columns: content == null ? 2 : 3,
    ...(compactOpen !== undefined ? { compactOpen } : { defaultCompactOpen }),
    onCompactOpenChange,
    ...(preferredCompactColumn !== undefined ? { preferredCompactColumn } : { defaultPreferredCompactColumn }),
    onPreferredCompactColumnChange,
    onPresentationChange,
  })
  const previousCompactLayout = useRef(layout.compactLayout)
  useEffect(() => {
    if (previousCompactLayout.current && !layout.compactLayout && layout.compactOpen) layout.setCompactOpen(false)
    previousCompactLayout.current = layout.compactLayout
  }, [layout.compactLayout, layout.compactOpen, layout.setCompactOpen])
  useNavigationSplitMeasurements(root)
  const resolve = (slot: NavigationSplitViewSlot) => (typeof slot === "function" ? slot(layout) : slot)
  const sidebarContent = resolve(sidebar)
  const nav = resolve(navigation)
  const compactStack = layout.compactLayout && compactPresentation === "stack"
  const compactColumn =
    !showSidebar && layout.compactColumn === "sidebar" ? (content != null ? "content" : "detail") : layout.compactColumn
  const hasPreviousColumn =
    compactColumn === "detail" ? content != null || showSidebar : compactColumn === "content" && showSidebar
  const sidebarHidden = !showSidebar || (compactStack ? compactColumn !== "sidebar" : !layout.sidebarOpen)
  const contentHidden = compactStack ? compactColumn !== "content" : layout.columnVisibility === "detailOnly"
  const detailHidden = compactStack && compactColumn !== "detail"
  const mobileNavigation =
    nav == null ? null : (
      <GlassPrimitive className="lq-adaptive-mobile-surface">
        <div className="lq-adaptive-mobile-navigation">{nav}</div>
      </GlassPrimitive>
    )
  const previousColumn = useRef<NavigationSplitViewColumn>(compactColumn)
  const columnInvokers = useRef<Partial<Record<NavigationSplitViewColumn, HTMLElement>>>({})
  useLayoutEffect(() => {
    if (compactStack && previousColumn.current !== compactColumn) {
      const target = columnInvokers.current[compactColumn]
      const selector =
        compactColumn === "sidebar"
          ? ".lq-adaptive-primary"
          : compactColumn === "content"
            ? ".lq-navigation-split-content"
            : ".lq-adaptive-content"
      const column = root.current?.querySelector<HTMLElement>(selector)
      if (target?.isConnected && column?.contains(target) && !target.closest("[inert]")) target.focus()
      else {
        const heading = column?.querySelector<HTMLElement>("h1[tabindex], h2[tabindex], h3[tabindex]")
        ;(heading ?? column)?.focus()
      }
    }
    previousColumn.current = compactColumn
  }, [compactStack, compactColumn, root])
  const defaultToggle = (
    <Button
      className="lq-adaptive-sidebar-toggle"
      variant="glass"
      leadingIcon={<Icon name="rectangle.split.2x1" />}
      aria-label={(sidebarHidden ? sidebarToggleLabels?.show : sidebarToggleLabels?.hide) as string}
      aria-expanded={!sidebarHidden}
      aria-controls={`${id}-primary`}
      onClick={() => layout.setSidebarOpen(sidebarHidden, "toggle")}
    />
  )
  if (showSidebar && sidebarToggle === undefined) {
    requireText(sidebarToggleLabels?.show, "NavigationSplitView.sidebarToggleLabels.show")
    requireText(sidebarToggleLabels?.hide, "NavigationSplitView.sidebarToggleLabels.hide")
  }
  const resolvedToggle = sidebarToggle === undefined ? defaultToggle : resolve(sidebarToggle)
  const hasSidebarControls =
    (resolvedToggle != null && typeof resolvedToggle !== "boolean") || (!sidebarHidden && !!sidebarTitle)
  const contentId = contentProps?.id ?? `${id}-content`
  return (
    <AdaptiveLayoutProvider controller={layout}>
      <div
        {...layout.getRootProps({
          ...rootProps,
          onClickCapture: (event) => {
            rootProps.onClickCapture?.(event as React.MouseEvent<HTMLDivElement>)
            const target =
              event.target instanceof Element
                ? event.target.closest<HTMLElement>("button, a[href], input, [tabindex]")
                : null
            if (compactStack && target && !target.closest(".lq-navigation-split-back"))
              columnInvokers.current[compactColumn] = target
          },
        })}
        ref={rootRef}
        className={`lq-adaptive-app ${className}`}
        data-content-inset={contentInset}
        data-columns={content == null ? "2" : "3"}
        data-column-visibility={layout.columnVisibility}
        data-compact-presentation={compactPresentation}
        data-compact-column={compactColumn}
        data-compact-back={compactPresentation === "stack" && hasPreviousColumn}
        data-variant={variant}
        data-sidebar-width={sidebarWidth}
        data-content-width={contentWidth}
        data-separation={separation}
        data-gap={gap}
        data-top-gap={topBar?.gap ?? gap}
        data-lq-visual-debug={visualDebug || undefined}
        data-scroll-behavior={scrollBehavior}
        data-top-state={layout.topBarState}
        data-bottom-state={layout.bottomBarState}
        data-collapsed={layout.topBarState === "hidden" && layout.bottomBarState === "hidden"}
        data-scroll-state={layout.bottomBarState}
        data-scroll-layout={layout.compactLayout ? "compact" : "wide"}
        data-sidebar-hidden={sidebarHidden}
        data-sidebar-enabled={showSidebar}
        data-sidebar-presentation={sidebarPresentation}
        data-sidebar-controls={hasSidebarControls}
        data-sidebar-title={(!sidebarHidden && !!sidebarTitle) || undefined}
        data-compact-navigation={showCompactNavigation}
        data-top-bar={topBar !== null}
        data-bottom-bar={bottomBar !== null}
      >
        <a
          className="lq-adaptive-skip"
          href={`#${contentId}`}
          onClick={() => {
            if (compactStack) layout.setPreferredCompactColumn("detail")
          }}
        >
          {requireText(skipLinkLabel, "NavigationSplitView.skipLinkLabel")}
        </a>
        {background != null && (
          <div className="lq-adaptive-background" aria-hidden="true">
            {background}
          </div>
        )}
        <main
          {...layout.getScrollProps(contentProps)}
          id={contentId}
          tabIndex={-1}
          className={`lq-adaptive-content ${contentProps?.className ?? ""}`}
          aria-label={contentProps?.["aria-label"] ?? title}
          inert={detailHidden || contentProps?.inert}
          aria-hidden={detailHidden || undefined}
        >
          {resolve(children)}
        </main>
        {content != null && (
          <section
            tabIndex={-1}
            className="lq-navigation-split-content"
            aria-label={contentColumnLabel}
            inert={contentHidden}
            aria-hidden={contentHidden || undefined}
          >
            {resolve(content)}
          </section>
        )}
        {compactPresentation === "stack" && hasPreviousColumn && (
          <div className="lq-navigation-split-back">
            <Button
              variant="glass"
              aria-label={requireText(backLabel, "NavigationSplitView.backLabel")}
              leadingIcon={<Icon name="chevron-left" />}
              onClick={() =>
                layout.setPreferredCompactColumn(compactColumn === "detail" && content != null ? "content" : "sidebar")
              }
            >
              {backLabel}
            </Button>
          </div>
        )}
        {topBar !== null && (
          <AppBar
            {...appBarAttributes(layout.getBarProps("top", topBar?.props))}
            placement="top"
            className={`lq-adaptive-toolbar ${topBar?.props?.className ?? ""}`}
            gap={gap}
            slots={{
              ...topBar,
              center: resolve(topBar?.center),
              sidebar: resolve(topBar?.sidebar),
              start:
                topBar?.start !== undefined ? (
                  resolve(topBar.start)
                ) : (
                  <div className="lq-adaptive-toolbar-leading">
                    {resolve(leading)}
                    <span className="lq-adaptive-toolbar-title">{title}</span>
                  </div>
                ),
              end:
                topBar?.end !== undefined ? (
                  resolve(topBar.end)
                ) : (
                  <div className="lq-adaptive-actions">{resolve(actions)}</div>
                ),
            }}
          />
        )}
        {bottomBar !== null && (
          <AppBar
            {...appBarAttributes(layout.getBarProps("bottom", bottomBar?.props))}
            placement="bottom"
            id={bottomBar?.props?.id ?? `${id}-navigation`}
            className={`lq-adaptive-navigation ${bottomBar?.props?.className ?? ""}`}
            gap={gap}
            data-navigation-only={
              (bottomBar?.center === undefined && !bottomBar?.start && !bottomBar?.end && !bottomBar?.sidebar) ||
              undefined
            }
            slots={{
              ...bottomBar,
              start: resolve(bottomBar?.start),
              end: resolve(bottomBar?.end),
              sidebar: resolve(bottomBar?.sidebar),
              center:
                bottomBar?.center !== undefined ? (
                  resolve(bottomBar.center)
                ) : showCompactNavigation && mobileNavigation ? (
                  <MinimizableBarRegion
                    className="lq-adaptive-mobile-region"
                    grow
                    expandLabel={requireText(
                      compactNavigation?.expandLabel,
                      "NavigationSplitView.compactNavigation.expandLabel",
                    )}
                    compactLabel={requireText(compactNavigation?.label, "NavigationSplitView.compactNavigation.label")}
                    compactIcon={compactNavigation?.icon}
                    items={[{ id: "navigation", content: mobileNavigation }]}
                  />
                ) : (
                  mobileNavigation
                ),
            }}
          />
        )}
        {showSidebar && (
          <aside
            {...sidebarProps}
            className={`lq-adaptive-navigation-stack ${sidebarProps?.className ?? ""}`}
            aria-label={sidebarProps?.["aria-label"]}
          >
            {/* biome-ignore lint/a11y/noStaticElementInteractions: Descendant focus restores the hidden toggle row, without adding an interactive wrapper. */}
            <div
              className="lq-adaptive-sidebar-controls"
              onFocus={() => layout.requestBarState("top", "expanded", "focus")}
            >
              {resolvedToggle}
              {!sidebarHidden && sidebarTitle && (
                <Text className="lq-adaptive-sidebar-title" variant="headline" wrap="nowrap">
                  {sidebarTitle}
                </Text>
              )}
            </div>
            <GlassPrimitive
              className="lq-adaptive-navigation-surface"
              data-custom-sidebar={(sidebarContent != null && typeof sidebarContent !== "boolean") || undefined}
            >
              <div
                {...layout.getSidebarProps(sidebarContentProps)}
                id={`${id}-primary`}
                tabIndex={-1}
                className={`lq-adaptive-primary ${sidebarContentProps?.className ?? ""}`}
                inert={sidebarHidden || sidebarContentProps?.inert}
              >
                {sidebarContent != null && typeof sidebarContent !== "boolean" && (
                  <div className="lq-adaptive-desktop-sidebar" inert={sidebarHidden}>
                    {sidebarContent}
                  </div>
                )}
                <div className="lq-adaptive-default-navigation">
                  <div className="lq-adaptive-sidebar-heading">{appName}</div>
                  {nav}
                  {sidebarFooter && <div className="lq-adaptive-sidebar-footer">{resolve(sidebarFooter)}</div>}
                </div>
              </div>
            </GlassPrimitive>
          </aside>
        )}
        {compactPresentation === "modal" && (compactSidebar != null || sidebarContent != null) && (
          <Overlay
            open={layout.compactOpen && layout.compactLayout}
            onOpenChange={layout.setCompactOpen}
            className="lq-adaptive-compact-overlay"
          >
            <div
              className="lq-adaptive-compact-sidebar"
              role="dialog"
              aria-modal="true"
              aria-label={requireText(compactSidebarLabel, "NavigationSplitView.compactSidebarLabel")}
            >
              <div className="lq-adaptive-compact-close">
                <Button
                  variant="glassProminent"
                  aria-label={requireText(compactSidebarCloseLabel, "NavigationSplitView.compactSidebarCloseLabel")}
                  leadingIcon={<Icon name="xmark" />}
                  onClick={() => layout.setCompactOpen(false)}
                />
              </div>
              <div className="lq-adaptive-compact-content">
                {compactSidebar != null ? resolve(compactSidebar) : sidebarContent}
              </div>
            </div>
          </Overlay>
        )}
      </div>
    </AdaptiveLayoutProvider>
  )
}

export {
  AdaptiveLayoutProvider,
  useAdaptiveLayoutContext,
  useAdaptiveLayoutInteraction,
  useNavigationSplitViewContext,
} from "../../shared/adaptive-layout-context"
export { useNavigationSplitView } from "../../shared/use-navigation-split-view"
