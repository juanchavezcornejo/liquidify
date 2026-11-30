# Table

## Purpose

Present structured records using native HTML table semantics and an idiomatic React translation of SwiftUI Table. Preserve semantic children for authored documents and use typed column renderers for interactive data.

## Anatomy

An optional table-local title/action bar precedes a named, focusable horizontal-overflow region containing the table. The bar uses shared inline padding aligned with cells (including inset), compact block padding, and a minimum title-only height, with title/start, center actions and end actions. Sort buttons occupy the header cell’s block padding instead of adding another control height, keeping single-line headers the same height as body rows while retaining the touch target minimum. It remains outside horizontal scrolling; compact containers stack the three areas and wrap their contents. The forwarded ref targets the table. Data mode composes Text and Button, native selection inputs, disclosure controls, a column-customization disclosure, and localized drag/drop status. This document control owns no glass surface; child controls retain their material behavior.

## Variants

`variant` is automatic, inset, or bordered. `alternatingRowBackgrounds` controls alternating surfaces. `columnHeaders` is automatic, visible, or visually hidden; header semantics remain available. Semantic children and data items/columns are mutually exclusive. Compact presentation defaults to local scrolling; firstColumn is explicit and may use renderCompactRow.

Optional `title: string` renders bold primary text and consumes the inherited HTML tooltip attribute. Optional `actions: {center?: ReactNode, end?: ReactNode}` accepts caller-owned controls in either rendering mode. Empty title/action content omits the bar. Column headers default to semibold Text and accent color; body text is secondary/regular. Custom cell content retains explicit typography. First-column emphasis is authored with `renderCell` and `<Text color="primary" weight="bold">`, so it follows column identity through reordering.

### SwiftUI → React prop map

| SwiftUI source family | React API | Adaptation and limits |
| --- | --- | --- |
| `Table` data initializers; `TableRow.init(_:)`; `Identifiable` | `items`, `getRowId` | Readonly typed records and globally unique string IDs. Static Swift result-builder rows become native `children`; data and semantic forms are exclusive. |
| `TableColumn` title/content/value initializers | `columns: readonly TableColumn<T>[]` with `id`, `header`, `label`, `renderCell` | React nodes and typed render functions replace localized-string/key-path overloads. Callers localize content. Explicit `label` names controls when the header is rich content. |
| Single/Set `selection` initializer overloads | `selectionMode`, `value / defaultValue / onChange` | `single` uses string or null; `multiple` uses readonly string IDs; `none` has no selection axis. Native selection inputs replace platform row-selection gestures. |
| `sortOrder` initializers; sortable `TableColumn` value/comparator/sortUsing initializers | `sortOrder / defaultSortOrder / onSortOrderChange`; column `sortable` | Ordered `{columnId, direction}` requests; caller sorts `items` with its own comparators. No Swift comparator objects or automatic sorting. |
| Hierarchical `Table(...children:...)`; `DisclosureTableRow(...isExpanded:content:)` | `getChildren`, `expandedRows / defaultExpandedRows / onExpandedRowsChange` | Child callback and expanded ID array; descendants retain selection on collapse. Native disclosure buttons, not a treegrid keyboard model. |
| `columnCustomization` initializer overloads; `TableColumnCustomization` state/reset/visibility | `columnCustomization / defaultColumnCustomization / onColumnCustomizationChange` | `{order, hidden, widths}` state; caller resets or persists it. Token widths are an additional web state field. |
| `customizationID`, `defaultVisibility`, `disabledCustomizationBehavior` | column `id`, `defaultVisibility`, `disabledCustomization` | Stable IDs and explicit reorder/resize/visibility locks; application controls visibility of customization UI with `customizable` (web extension, false by default). |
| `TableColumn.width(_:)`, `width(min:ideal:max:)` | column `width` token or `{min?, ideal, max?}` | Finite token steps; fixed-token columns are not user-resizable. No arbitrary point values; content may need local horizontal overflow. |
| `TableColumnContent.alignment(_:)` | column `alignment` | automatic/leading/center/trailing/numeric; numeric adds tabular figures. |
| `tableStyle`; `alternatingRowBackgrounds` | `variant`, `alternatingRowBackgrounds` | automatic/inset/bordered and optional row surfaces; no custom Swift style protocol or deprecated constructor boolean. |
| `tableColumnHeaders` | `columnHeaders` | automatic/visible/hidden; hidden retains semantic associations. |
| `selectionDisabled(_:)` | `isRowSelectable` | Inverts eligibility to native disabled selection inputs. |
| `draggable`, `dropDestination`; legacy `itemProvider` | `dragDrop` | `getDragItems` supplies MIME/string payloads; `acceptedTypes`, `canDrop` and boolean/async `onDrop` validate browser data/files. Request fields `sourceIds`, `target`, `position`, `operation` make insertion/mutation caller-owned. No Transferable/UTType/NSItemProvider bridge. |
| `hoverEffect(_:isEnabled:)` | `hoverEffect?: TableHoverEffect` or `false` | Both modes; automatic (default) resolves to highlight; false disables styling. Lift adds block-axis scale and a row shadow. No native pointer morphing, lighting, or gaze effects. |
| `onHover(perform:)` | `onHover?: (hovered: boolean, item: T) => void` | Typed rows only; entry/exit observation independent of visual effects. Unlike applying SwiftUI's modifier to the whole Table, this explicitly observes each row. Semantic children retain native pointer handlers. |
| `contextMenu(menuItems:)` | `getRowProps`, `renderRowActions` | Native row events/attributes and caller-composed action controls. Native context-menu previews are intentionally unsupported. |
| SwiftUI compact first-column behavior | `compactPresentation`, `renderCompactRow` | Explicit scroll (default) or firstColumn policy; optional rich compact renderer. Browser container width replaces OS size-class inference. |
| `Text.bold`, `foregroundStyle(.primary)`; related `navigationTitle` | `title` | Optional table-local visible title; web composition, not a SwiftUI Table initializer. Replaces native tooltip use of the inherited HTML title attribute. |
| `toolbar`, `ToolbarItemGroup`, `ToolbarItemPlacement.principal/topBarTrailing` | `actions.center`, `actions.end` | Table-local logical positions with shared spacing; web composition, not platform-dependent toolbar placement parity. |
| `TableColumn` custom content, `foregroundStyle`, `fontWeight` | existing `renderCell` + `Text.color/weight` | Optional primary/bold column content; no native or React first-column emphasis switch. Semantic colors adapt to dark mode. |
| `foregroundStyle`, related `tint`; `tableStyle` | accent headers, secondary body, separator and hover defaults | Liquidify presentation choices, not universal SwiftUI defaults or List separator modifiers. |
| *(web-only; no SwiftUI Table caption initializer)* | `caption` | Native HTML caption, independent of column labels. |
| *(web-only)* | `getRowLabel`, `labels` | Accessible row names (default ID) and localized control/status labels (default English); do not translate data values. |
| *(web-only)* | `children`, native table attributes, `className`, `ref` | Semantic HTML branch and browser integration; ref targets the table. |

Reviewed 2026-11-07 against official Apple root pages and their relevant initializer/modifier links. Durable receipts and the finite coverage inventory are in liquidify-page `content/research/reactify-api-research-2026-11-07.json`; ignored retrieval excerpts are `tmp/refs/table.md`. This is a family-level React adaptation, not a claim to implement every SwiftUI overload or inherited View modifier.

Primary sources: https://developer.apple.com/documentation/swiftui/table ; https://developer.apple.com/documentation/swiftui/tablecolumn ; https://developer.apple.com/documentation/swiftui/disclosuretablerow ; https://developer.apple.com/documentation/swiftui/tablecolumncustomization ; https://developer.apple.com/documentation/swiftui/tablerowcontent ; https://developer.apple.com/documentation/swiftui/tablecolumncontent ; https://developer.apple.com/documentation/swiftui/tablestyle .

## States

Hover API: exported `TableHoverEffect = "automatic" | "highlight" | "lift"`; `hoverEffect` defaults to automatic, with false disabling only visuals. No separate rowHover boolean. Lift uses a block-axis scale and continuous shadow, with stable block gutters; reduced motion removes scaling/transitions but retains the static surface/shadow. No changes to column widths, cursor, focusability, or selection.

Callbacks: non-touch row entry emits true and exit emits false; transitions between descendants do not emit. Pointer cancellation, removal/collapse of an observed row, and unmounting the data table clear it exactly once. Native getRowProps pointer handlers compose with observation. Callback observation remains active with hoverEffect=false and with selected/drop-target styling.

Presentation: pointer outside → hovered → outside on hover-capable fine pointers only. Hover is visual and never changes focus/selection; selected and drop-target states take priority. Coarse pointers retain the resting appearance. Title/actions absent ↔ present follows props with no interaction state.

Selection: none → selected → unselected, with single or multiple cardinality. Disabled selections ignore requests. Sorting: unsorted → ascending → descending → unsorted; ordinary activation replaces descriptors, Shift retains other descriptors. Expansion: collapsed ↔ expanded, retaining selected and expanded descendant IDs. Hidden descendant row subtrees unmount: cell-local React state, uncontrolled field drafts, and effects reset when those rows remount. Persist durable drafts outside the row renderer, keyed by row identity. Customization: visible ↔ hidden except the last visible column; movable columns exchange places unless either position is locked; flexible widths move between bounded token steps. Drag: idle → choosing target → pending → success/rejected → idle; cancellation returns to idle; invalid/self/descendant targets are disabled.

## Sizes

Not sizable: no control size axis. Width tokens are narrow, regular, medium, wide, extraWide and resolve from existing spacing tokens. Long content scrolls within the component. Parent layout owns available block size. Native text zoom remains supported.

## Interaction

An uncommitted move is cancelled as a whole if any source ID disappears from
the complete row model, including one source from a multiple-row move. Destination
choices close and localized rejection feedback is announced. Reordering or
collapsing still-existing rows does not cancel it. Source and destination IDs are
validated before serialization and drop submission. Invalidated native drags stay
internal until drag end and cannot become external copies. Once onDrop has been
called, the application owns its asynchronous mutation; normal pending completion
and unmount guards remain in force.

Native dragover and drop use the same row-relative before/on/after position for acceptance. A rejected position never advertises an accepted drop; caller-prevented native events remain caller-owned.

Selection-specific callable overloads preserve JSX spread discriminants and
contextually typed callbacks without assertions. The general TableProps overload
retains union-typed caller compatibility. Secondary state constraints remain
independent, and the shared ExclusiveState helper is unchanged.

Every public controlled/default pair is mutually exclusive at the TypeScript boundary, including independent secondary state axes. Omitting both retains the documented uncontrolled default; callbacks remain optional in either mode.

controlled: yes
controlled-axis: sortOrder / defaultSortOrder / onSortOrderChange
controlled-axis: expandedRows / defaultExpandedRows / onExpandedRowsChange
controlled-axis: columnCustomization / defaultColumnCustomization / onColumnCustomizationChange

Each axis independently supports controlled and uncontrolled state. Callbacks notify requests; controlled props remain authoritative. The application owns sorting, persistence, mutation of item data, and transfer decoding. Native drag/drop and visible keyboard-accessible move/target controls share the same drop validation. Failed asynchronous drops announce localized failure. Native row handlers can cancel library actions.

## Accessibility


### Consumer-owned text contract
Labels have no defaults. Selection and customization require their feature-specific fields statically; hierarchy and transfer callbacks are checked when configured. Row controls require getRowLabel; IDs are not names. columnWidthValueText supplies spoken width values. See docs/consumer-owned-text.md for the complete feature matrix.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

Native caption, th scope, table ref and ARIA attributes are preserved. Explicit aria-labelledby/aria-label wins; otherwise the region uses the caption then the visible title, and an otherwise unnamed table uses the title. The title is not an arbitrary heading. Static rows gain no tab stop, pointer cursor, or activation handler; embedded controls retain native operation. The region is named when a caption, title, or caller-provided accessible name exists. Native radio/checkbox selection and disclosure buttons support standard keyboard operation. Sort headers expose aria-sort on the primary sorted column. Width range inputs expose token names as value text. Customization controls have explicit names. Drag/drop status is polite and localized; inaccessible drag-only interactions are never required. No unsupported treegrid claim is made.

### Typography convention

Table is the explicit composition exception in ADR-0028 and the API charter:
headers, captions, cells, compact rows and actions accept caller-owned React
content. Use explicit Text nodes for per-instance typography; existing nodes are
not rewrapped. There is no uniform labelProps seam. The optional string title
retains bold primary text and utility labels retain shared control defaults.
Subtree token overrides remain available; no raw style API is introduced.

## Tokens

--lq-z-sticky, --lq-motion-hover-scale, --lq-shadow-level1, --lq-duration-fast, --lq-easing-standard, --lq-table-pad (cell padding and shared title/action inline padding), --lq-table-separator (adaptive horizontal rules), --lq-font-weight-bold, --lq-font-weight-regular, --lq-radius-8, --lq-color-system-gray-4-default-light/dark, --lq-color-label-primary-light/dark, --lq-color-label-secondary-light/dark, --lq-font-size-body, --lq-line-height-body, --lq-font-weight-semibold, --lq-space-1, --lq-space-2, --lq-space-4, --lq-space-8, --lq-space-12, --lq-space-20, --lq-space-40, --lq-hit-target-touch, --lq-space-48, --lq-space-64, --lq-color-separator, --lq-color-accent, --lq-color-bg-secondary, --lq-color-bg-tertiary. No inline authored styles. Text and Button own typography and control behavior.

## Platforms

Web adaptation across supported Chromium/WebKit/Firefox engines; native HTML keeps platform input behavior. Compact first-column mode is opt-in rather than silently hiding document data. Native OS transfer type registries and native SwiftUI points are not reproduced.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | keyboard | keyboard | pointer | pointer | pointer |
| iOS | touch | touch | touch | touch | touch |
| iPadOS | touch | touch | keyboard | keyboard | keyboard |

The matrix is an acceptance target; execution evidence is reported separately.

## Acceptance criteria

- Top-bar slots render independently, wrap at the existing compact breakpoint, align with cells, and stay outside horizontal scrolling in LTR/RTL and text zoom.
- Header labels and sort indicators share semibold weight and accent color; secondary/regular body defaults preserve explicitly authored Text styles and semantic row headers.
- Gray rounded row hover is seamless and does not shift layout; touch, selected rows, and drop-target states do not acquire the hover treatment.
- Preserve semantic captions, row/column headers, ref forwarding and local overflow.
- Independent selection, sorting, expansion and customization axes notify exactly once per accepted request.
- Collapsing hierarchy retains selected descendants and rejects cyclic/duplicate identities.
- Keep fixed widths fixed and flexible widths within token constraints; respect customization locks.
- Keyboard-accessible move controls exercise the same target validation as pointer drops; external files/text are captured during the drop event.
- Failure feedback is localized and no asynchronous state updates occur after unmount.
- SSR and ordinary imports initialize no highlighter or browser-only work.

## Out of scope

Pagination, virtualization, automatic data sorting/mutation, platform-native transfer registrations, OS context-menu previews, and continuous arbitrary pixel resizing. Semantic HTML children do not opt into data-mode state machinery. Native treegrid keyboard navigation is not claimed; hierarchy uses disclosure buttons in a native table.

Presentation mapping reviewed 2026-11-22: https://developer.apple.com/documentation/swiftui/tablecolumn ; https://developer.apple.com/documentation/swiftui/view/foregroundstyle(_:) ; https://developer.apple.com/documentation/swiftui/view/fontweight(_:) ; https://developer.apple.com/documentation/swiftui/toolbaritemplacement/principal ; https://developer.apple.com/documentation/swiftui/toolbaritemplacement/topbartrailing .

Hover mapping reviewed 2026-11-22: https://developer.apple.com/documentation/swiftui/view/hovereffect(_:isenabled:) ; https://developer.apple.com/documentation/swiftui/hovereffect/lift ; https://developer.apple.com/documentation/swiftui/view/onhover(perform:) .
