# NavigationSplitView

## Purpose

Two- or three-column navigation using SwiftUI's sidebar/content/detail model and
idiomatic React state. Shared bar, safe-area, scrolling and modal mechanics are
explicit web extensions. Content, selection, routing and persistence remain
caller-owned.

## Anatomy

Native root div and skip link, detail main, optional content section, sidebar
aside, optional top/bottom bars and decorative background outside the scroller.
Compact stack keeps columns mounted but only the active one interactive. Modal
compact navigation uses the shared Overlay for containment and return focus.
The native root ref is forwarded; multiple owned elements reject asChild.

The root's native `hidden` boolean conceals the entire shell without unmounting
its columns, bars or caller content. Revealing it retains child identity and
draft state. `hidden="until-found"` remains browser-owned where supported; the
ordinary-hidden CSS rule excludes this value case-insensitively. Current React
native attribute types accept boolean `hidden`; this does not add a string prop.

### Custom sidebar layout

The shell allocates the sidebar region; the application owns layout and
scrolling inside the `sidebar` slot. Supply one content wrapper or a complete
Sidebar component rather than bare sibling headings and controls. In expanded
layouts the shell stretches its direct sidebar children to fill the available
space; a React fragment does not create a layout wrapper.

For a vertical custom sidebar, give the supplied wrapper `display: flex`,
`flex-direction: column`, `flex: 1`, `min-inline-size: 0`, `min-block-size: 0`,
`overflow: auto` and token-backed gap and padding such as `var(--lq-space-16)`.
Padding keeps content clear of the rounded sidebar edges. Place the heading and
controls inside that wrapper so they retain their intrinsic heights.
The TwoColumns and ThreeColumns stories demonstrate this caller-owned recipe.

### Native element ownership and localized actions

| Prop seam | Owned element and behavior |
| --- | --- |
| ref, className, root native props | Outer div. Root id/ARIA/events stay on that container; children are the detail slot rather than a replacement root. |
| contentProps | The owned detail main/scroll element. className is merged; native scroll/focus handlers and ref compose through the controller getter. The shell owns its generated id and tabIndex=-1, title-based default naming, effective inert and compact aria-hidden. Supply main content, not a nested main. |
| sidebarProps | Outer aside landmark; className is merged and aria-label and aria-labelledby are consumer-owned. |
| sidebarContentProps | Inner primary sidebar div; className is merged and its ref/events compose with the sidebar getter. The shell owns generated id/tabIndex and combines caller inert with presentation concealment. |
| contentColumnLabel | Accessible name of the optional middle section. Its ID/focus/inert policy is shell-owned; it is not contentProps. |
| topBar.props / bottomBar.props | Corresponding header/footer AppBar, with native controller event/ref composition. The shell retains its bar classes/state and explicit navigation ID; owned children/raw HTML are discarded before slot composition. |
| sidebarToggle / compactSidebar / other node slots | Opaque caller-owned React content or controller render callbacks. Their controls retain native ref/event ownership; the shell does not clone an arbitrary inner control. |
| compactSidebarHeader | Optional renderer for the modal header. Spread the supplied Button props onto the close control to keep its accessible name, icon and dismissal action. The default header renders the close button alone. |
| compactSidebarTransition | Defaults to zoom. Slide moves the entire modal panel from the leading edge and back on dismissal. Both modes honor reduced motion. |

`compactNavigation.label` remains visible compact text, while optional `compactNavigation.expandLabel` names its restore action verbatim. The default action remains `Expand navigation`. These are independent of backLabel, sidebarToggleLabels and compactSidebarCloseLabel. Caller translations are not lowercased or concatenated into a new action phrase.

## Variants

variant: automatic, balanced or prominentDetail; semantic sidebarWidth/contentWidth
presets compact/regular/wide use library tokens, not raw dimension props.
compactPresentation defaults to stack; modal keeps the detail canvas behind a
separate navigation overlay. sidebarPresentation inset/overlay controls expanded
sidebar allocation. Explicit topBar/bottomBar configs retain independent
pinned/minimize/hide policies; null omits a bar.

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
| --- | --- | --- |
| `NavigationSplitView(sidebar:detail:)` | `sidebar / children` | Two columns; slots accept React nodes or controller render functions. |
| `NavigationSplitView(sidebar:content:detail:)` | `sidebar / content / children` | Optional middle content creates a genuine third column. |
| `columnVisibility: Binding<NavigationSplitViewVisibility>` | `value / defaultValue / onChange` | automatic, all, doubleColumn, detailOnly; ignored for compact column selection. |
| `preferredCompactColumn: Binding<NavigationSplitViewColumn>` | `preferredCompactColumn / defaultPreferredCompactColumn / onPreferredCompactColumnChange` | Independent sidebar/content/detail preference; Back requests the preceding column. |
| `navigationSplitViewStyle` | `variant` | automatic, balanced and prominentDetail are responsive web arrangements. |
| `navigationSplitViewColumnWidth(_:)` / `(min:ideal:max:)` | `sidebarWidth / contentWidth` | Token-backed preferred compact/regular/wide presets (regular default). Fixed/flexible native numeric overloads are deliberately consolidated; no arbitrary point constraints or user-resize API. |
| `navigationTitle / toolbar` | `title / topBar / bottomBar` | React content/configuration; browser bar mechanics are extensions. |
| *(web-only)* | `compactPresentation / compactOpen / defaultCompactOpen / onCompactOpenChange / compactSidebar / compactSidebarHeader` | Shows the compact sidebar in a dismissible modal presentation. |
| *(web-only)* | `background / contentInset / contentProps / skipLinkLabel / sidebarPresentation` | Decorative viewport background, measured scroll clearance and native integration. |
| *(web-only)* | `navigation / appName / sidebarTitle / sidebarFooter / sidebarToggle / sidebarToggleLabels / sidebarProps / sidebarContentProps / showSidebar` | Composable sidebar content and optional legacy destination bar recipe. |
| *(web-only)* | `leading / actions / gap / separation / scrollBehavior / onPresentationChange / showCompactNavigation / compactNavigation / visualDebug` | Shared adaptive bar engine extensions; not Apple API parity. |
| *(web-only)* | `compactSidebarLabel / compactSidebarCloseLabel / contentColumnLabel / backLabel / className / ref / native div attributes` | Localized accessible names, back control and browser integration. |

All eight two-/three-column initializer families (unbound, visibility-bound, compact-column-bound, and both bindings) use the same slots and independent React state axes. SwiftUI's automatic List/NavigationLink selection coordination is application-owned: compose a path-based NavigationStack in a column when deeper navigation is needed. The column slots alone do not synthesize a nested destination stack. Native drag-resizing, toolbar placement, and OS size-class behavior are not promised. `asChild` is intentionally unavailable because this layout owns multiple semantic regions.

Reviewed 2026-11-07. Durable receipts and bounded family inventory: liquidify-page `content/research/reactify-api-research-2026-11-07.json`; ignored excerpts: `tmp/refs/navigation-split-view.md`. Source families and inherited web extensions are classified without asserting all SwiftUI View APIs were implemented.

Sources reviewed: https://developer.apple.com/documentation/swiftui/navigationsplitview,
https://developer.apple.com/documentation/swiftui/navigationsplitviewvisibility,
https://developer.apple.com/documentation/swiftui/navigationsplitviewcolumn,
https://developer.apple.com/documentation/swiftui/navigationsplitviewstyle.

## States

Expanded visibility: automatic resolves all available columns; all shows all;
doubleColumn hides the sidebar only for three-column compositions; detailOnly
shows detail. Compact stack selects one semantic column independently of expanded
visibility. In a two-column view, a preferred content column resolves to detail
without mutating the caller's requested state. Modal open is independent from
both visibility and preferred column; expansion to desktop requests dismissal.
Each bar independently transitions expanded/minimized/hidden.

## Sizes

Not sizable. Width presets describe columns, not a control-size axis. Container
queries determine compact mode at 48rem. Columns allow min-inline-size:0 and
contain their own overflow. Safe areas and measured bars own scroll clearance;
contentInset none removes padding but retains native fragment scroll clearance.
Each shell's sidebar visibility, presentation and controls style only its owned
regions. An independently nested shell retains its own column/bar allocation;
ancestor state changes may resize its host but do not replace its presentation state.

## Interaction

Uncontrolled sidebar presentation observations retain the initiating reason (for example toggle). Controlled parent commits report controlled; rejected requests emit no presentation observation and cannot leak a stale reason into later commits.

Every public controlled/default pair is mutually exclusive at the TypeScript boundary, including independent secondary state axes. Omitting both retains the documented uncontrolled default; callbacks remain optional in either mode.

controlled: yes
controlled-axis: preferredCompactColumn / defaultPreferredCompactColumn / onPreferredCompactColumnChange
controlled-axis: compactOpen / defaultCompactOpen / onCompactOpenChange

The primary visibility triad and both independent secondary triads use the
shared useControllableState contract. Controlled requests notify without
mutating props; defaults seed once; no-op requests are silent. Column slots
receive the split-view controller, including setPreferredCompactColumn and
setCompactOpen. The headless useNavigationSplitView accepts root/scroll refs,
column count and the same state channels. Generic AdaptiveLayoutProvider and
bar interaction helpers remain reusable across navigation and standalone bars.

## Accessibility


### Consumer-owned text contract
skipLinkLabel is required. Standard sidebar toggles, compact stack back controls, compact modal navigation and its close control, and minimized navigation require consumer text when configured. Column and bar names have no default.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

Preserve native landmarks, labels, refs and controls. Inactive compact columns
are inert and aria-hidden. Forward navigation focuses a supplied focusable
heading or column; Back restores the invoking control. Modal navigation contains
focus, closes on Escape, and restores focus through shared Overlay infrastructure.
Caller router adapters manage URL changes and route focus. Reduced motion snaps
transitions; icon-only controls require accessible names.

## Tokens

Column widths use --lq-space-40 multiples. Gaps use --lq-space-8/16/24; shared bars
and GroupBox/Button content own material. Existing adaptive CSS owns safe-area
and viewport measurements; public --lq-layout-content-gutter,
--lq-layout-top-inset and --lq-layout-bottom-inset remain read-only geometry.

## Platforms

Chromium/WebKit, compact/wide, reduced motion and text enlargement. The headless
controller uses a stable HTMLElement scroll ref, not window scrolling. Root and
subpath share context identity while instances retain independent state.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | geometry | geometry | geometry | geometry | geometry |
| iOS | geometry | geometry | geometry | geometry | geometry |
| iPadOS | geometry | geometry | geometry | geometry | geometry |

These are web token modes, not native-device parity claims.

## Acceptance criteria

- Genuine two/three columns, all visibility modes and compact back navigation.
- Independent controlled/uncontrolled triads, rejection, external state updates.
- Focus containment/restoration, no hidden interactive columns, no document overflow.
- Preserve existing bar state, child input identity, geometry and native handlers.
- Public package/subpath exports, CSS composition, SSR and consumer smoke pass.
- Standalone Interior story uses supplied content and public components without website CSS.

## Out of scope

Native OS gestures, implicit routing/history, selection synchronization, persistence,
window scrolling, virtualization, platform title-document proxies and package publication.
