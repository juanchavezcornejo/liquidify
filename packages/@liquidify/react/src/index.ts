/**
 * React component library for Apple's Liquid Glass material.
 *
 * `@liquidify/react` is the consumer-facing package. It exports React components
 * that render the Liquid Glass material using the four-layer engine from
 * `@liquidify/glass` and design tokens from `@liquidify/tokens`.
 *
 * ## Component structure
 *
 * Every component lives in `src/components/<name>/` as exactly five files:
 *
 * - `spec.md` — canonical specification (§11 schema)
 * - `<name>.tsx` — implementation
 * - `<name>.test.tsx` — unit tests
 * - `<name>.stories.tsx` — Storybook stories
 * - `<name>.e2e.spec.ts` — Playwright end-to-end tests
 *
 * ## Exports
 *
 * Named exports only. No default exports.
 *
 * ## Unit policy (ADR-0003)
 *
 * `rem`-primary, tokens-only. All visual values come from `--lq-*` tokens.
 * Raw `px`, `em`, and `pt` are forbidden — enforced by `no_raw_css_units.py`.
 *
 * @see ADR-0003 — CSS units and token policy
 * @see §07 — Repository structure (bible)
 * @see §11 — Spec as source of truth (bible)
 */

// The aggregate stylesheet — the whole catalog's rules plus the base-token /
// glass-engine @imports. Component `.tsx` files no longer side-effect-import
// styles.css themselves (LQ-audit Phase 4 · §6.7): a per-component subpath
// (`@liquidify/react/<name>`) ships only its own composed CSS module, while
// this aggregate entry pulls the full sheet so `@liquidify/react` stays a
// zero-config convenience. `styles.css` is the authoritative source; the
// per-component modules are a deterministic decomposition of it
// (scripts/build/compose_react_styles.py, enforced by react_styles_composed_fresh).
import "./styles.css"

// Re-exported from `@liquidify/glass` so a single `pnpm add @liquidify/react`
// is a complete, zero-config install — the README quick start wraps its
// example in `<Theme>` without a second package install. `@liquidify/glass`
// stays a direct dependency (declared in package.json) for consumers who
// need the lower-level engine (e.g. `useGlass`, `Material`, `Backdrop`)
// directly; this barrel only re-exports the top-level providers a typical
// consumer reaches for first.
export type { ThemeContextValue, ThemeProps, ThemeScheme } from "@liquidify/glass"
export { THEME_SCHEMES, Theme, useThemeContext } from "@liquidify/glass"
export type {
  ActionSheetAction,
  ActionSheetActionRole,
  ActionSheetPlacement,
  ActionSheetProps,
  ActionSheetTitleVisibility,
} from "./components/action-sheet/action-sheet"
export { ActionSheet } from "./components/action-sheet/action-sheet"
export type { AlertAction, AlertActionRole, AlertProps } from "./components/alert/alert"
export { Alert } from "./components/alert/alert"
export type { AppBarProps } from "./components/app-bar/app-bar"
export { AppBar } from "./components/app-bar/app-bar"
export type { BannerAction, BannerActionRole, BannerProps, BannerStatus } from "./components/banner/banner"
export { Banner } from "./components/banner/banner"
export type { BarLayoutProps, BarLayoutSlots, LayoutSlot, LayoutSpacing } from "./components/bar-layout/bar-layout"
export { BarLayout } from "./components/bar-layout/bar-layout"
export type {
  ButtonAnchorProps,
  ButtonAsChildProps,
  ButtonProps,
  ButtonRole,
  ButtonSize,
  ButtonVariant,
} from "./components/button/button"
export { Button } from "./components/button/button"
export type { CodeProps } from "./components/code/code"
export { Code } from "./components/code/code"
export type { CodeBlockProps, CodeToken } from "./components/code-block/code-block"
export { CodeBlock } from "./components/code-block/code-block"
export type { ColorPickerProps } from "./components/color-picker/color-picker"
export { ColorPicker } from "./components/color-picker/color-picker"
export type {
  ContextMenuItem,
  ContextMenuItemRole,
  ContextMenuPlacement,
  ContextMenuProps,
} from "./components/context-menu/context-menu"
export { ContextMenu } from "./components/context-menu/context-menu"
export type { ControlGroupProps, ControlGroupSize } from "./components/control-group/control-group"
export { ControlGroup } from "./components/control-group/control-group"
export type { DatePickerFormatters, DatePickerLabels, DatePickerProps } from "./components/date-picker/date-picker"
export { DatePicker } from "./components/date-picker/date-picker"
export type { DialogAction, DialogActionRole, DialogProps, DialogSize } from "./components/dialog/dialog"
export { Dialog } from "./components/dialog/dialog"
export type { DisclosureGroupProps, DisclosureGroupVariant } from "./components/disclosure-group/disclosure-group"
export { DisclosureGroup } from "./components/disclosure-group/disclosure-group"
export type { DividerProps } from "./components/divider/divider"
export { Divider } from "./components/divider/divider"
export type { EmptyStateProps } from "./components/empty-state/empty-state"
export { EmptyState } from "./components/empty-state/empty-state"
export type {
  ExpandableBarRegionActions,
  ExpandableBarRegionProps,
} from "./components/expandable-bar-region/expandable-bar-region"
export { ExpandableBarRegion } from "./components/expandable-bar-region/expandable-bar-region"
export type { FigureProps } from "./components/figure/figure"
export { Figure } from "./components/figure/figure"
export type {
  FormBodyProps,
  FormHeaderProps,
  FormProps,
  SectionProps,
} from "./components/form/form"
export { Form, Section } from "./components/form/form"
export type { GaugeProps, GaugeStyle } from "./components/gauge/gauge"
export { Gauge } from "./components/gauge/gauge"
export type { GroupBoxProps } from "./components/group-box/group-box"
export { GroupBox } from "./components/group-box/group-box"
export type { HeadingProps } from "./components/heading/heading"
export { Heading } from "./components/heading/heading"
export type { LabelProps, LabelVariant } from "./components/label/label"
export { Label } from "./components/label/label"
export type { LabeledContentAlign, LabeledContentProps } from "./components/labeled-content/labeled-content"
export { LabeledContent } from "./components/labeled-content/labeled-content"
export type {
  LinkActionProps,
  LinkNavigationProps,
  LinkProps,
  LinkTarget,
  LinkVariant,
} from "./components/link/link"
export { Link } from "./components/link/link"
export type {
  ListActionItemProps,
  ListItemProps,
  ListNavigationItemProps,
  ListProps,
  ListSectionProps,
  ListSelectionItemProps,
  ListStaticItemProps,
} from "./components/list/list"
export { List } from "./components/list/list"
export type {
  MenuItem,
  MenuItemRole,
  MenuNode,
  MenuPlacement,
  MenuProps,
  MenuSection,
  MenuSize,
  MenuSubmenu,
} from "./components/menu/menu"
export { Menu } from "./components/menu/menu"
export type { MinimizableBarRegionProps } from "./components/minimizable-bar-region/minimizable-bar-region"
export { MinimizableBarRegion } from "./components/minimizable-bar-region/minimizable-bar-region"
export type {
  NavigationSplitViewBarOptions,
  NavigationSplitViewProps,
  NavigationSplitViewSlot,
} from "./components/navigation-split-view/navigation-split-view"
export { NavigationSplitView } from "./components/navigation-split-view/navigation-split-view"
export type { NavigationStackController, NavigationStackProps } from "./components/navigation-stack/navigation-stack"
export { NavigationStack } from "./components/navigation-stack/navigation-stack"
export type { PageControlProps, PageControlSize } from "./components/page-control/page-control"
export { PageControl } from "./components/page-control/page-control"
export type { PanelProps } from "./components/panel/panel"
export { Panel } from "./components/panel/panel"
export type { PickerItem, PickerPlacement, PickerProps, PickerVariant } from "./components/picker/picker"
export { Picker } from "./components/picker/picker"
export type { PopoverAlign, PopoverPlacement, PopoverProps } from "./components/popover/popover"
export { Popover } from "./components/popover/popover"
export type { ProgressIndicatorProps, ProgressIndicatorSize } from "./components/progress-indicator/progress-indicator"
export { ProgressIndicator } from "./components/progress-indicator/progress-indicator"
export type {
  SegmentedControlItemProps,
  SegmentedControlProps,
  SegmentedControlSize,
} from "./components/segmented-control/segmented-control"
export { SegmentedControl } from "./components/segmented-control/segmented-control"
export type { ShareLinkProps } from "./components/share-link/share-link"
export { ShareLink } from "./components/share-link/share-link"
export type {
  SheetCornerRadius,
  SheetDetent,
  SheetDragIndicator,
  SheetProps,
} from "./components/sheet/sheet"
export { Sheet } from "./components/sheet/sheet"
export type {
  SidebarFooterProps,
  SidebarGroupProps,
  SidebarHeaderProps,
  SidebarItemProps,
  SidebarLinkItemProps,
  SidebarProps,
  SidebarSectionProps,
  SidebarSelectionItemProps,
} from "./components/sidebar/sidebar"
export {
  Sidebar,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarSection,
} from "./components/sidebar/sidebar"
export type { SliderProps, SliderVariant } from "./components/slider/slider"
export { Slider } from "./components/slider/slider"
export type { StepperCallbackProps, StepperProps, StepperValueProps } from "./components/stepper/stepper"
export { Stepper } from "./components/stepper/stepper"
export type {
  TableColumn,
  TableColumnCustomization,
  TableColumnWidth,
  TableDataBaseProps,
  TableDragDropOptions,
  TableDragItem,
  TableDropPosition,
  TableDropRequest,
  TableHoverEffect,
  TableLabels,
  TableProps,
  TableRenderRow,
  TableSortDescriptor,
} from "./components/table/table"
export { TABLE_COLUMN_WIDTHS, Table } from "./components/table/table"
export type { TabsItemProps, TabsProps } from "./components/tabs/tabs"
export { Tabs } from "./components/tabs/tabs"
export type {
  TextColor,
  TextElement,
  TextFontDesign,
  TextLineHeight,
  TextProps,
  TextResponsiveStyle,
  TextStyle,
  TextTracking,
  TextTransform,
  TextWeight,
  TextWrap,
} from "./components/text/text"
export { Text } from "./components/text/text"
export type {
  TextEditorInputMode,
  TextEditorProps,
  TextEditorResizable,
  TextEditorSizing,
} from "./components/text-editor/text-editor"
export { TextEditor } from "./components/text-editor/text-editor"
export type {
  TextFieldMultilineProps,
  TextFieldProps,
  TextFieldSingleLineProps,
  TextFieldSizing,
  TextFieldVariant,
} from "./components/text-field/text-field"
export { TextField } from "./components/text-field/text-field"
export type { ToggleProps, ToggleSize } from "./components/toggle/toggle"
export { Toggle } from "./components/toggle/toggle"
export type { TooltipAlign, TooltipPlacement, TooltipProps } from "./components/tooltip/tooltip"
export { DEFAULT_TOOLTIP_DELAY_MS, Tooltip } from "./components/tooltip/tooltip"
export type { IconName, IconProps } from "./icon"
export { ICON_NAMES, Icon } from "./icon"
export type {
  ComposedProps,
  ControlProps,
  LiquidColor,
  LiquidTint,
  LiquidTintValue,
  PresentationalProps,
  SizedControlProps,
  SlottableProps,
  TintableControlProps,
} from "./liquid-component-props"
export { LIQUID_ACCENT, LIQUID_COLORS, LIQUID_TINTS } from "./liquid-component-props"
export type { AdaptiveLayoutInteractionOptions, AdaptiveLayoutProviderProps } from "./shared/adaptive-layout-context"
export {
  AdaptiveLayoutProvider,
  useAdaptiveLayoutContext,
  useAdaptiveLayoutInteraction,
  useNavigationSplitViewContext,
} from "./shared/adaptive-layout-context"
export type { AdaptiveRegionTriggerProps } from "./shared/adaptive-region-trigger"
export type {
  AdaptiveBarOptions,
  AdaptiveBarPlacement,
  AdaptiveBarState,
  AdaptiveInteractionTarget,
  AdaptiveLayoutController,
  AdaptiveLayoutReason,
  AdaptivePresentationChange,
  AdaptiveScrollBehavior,
  AdaptiveStateChange,
  NavigationSplitViewColumn,
  NavigationSplitViewController,
  NavigationSplitViewVisibility,
  UseNavigationSplitViewOptions,
} from "./shared/use-navigation-split-view"
export { useNavigationSplitView } from "./shared/use-navigation-split-view"
export type { Size } from "./sizing"
export { SIZE_SCALE } from "./sizing"
