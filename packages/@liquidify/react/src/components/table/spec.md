# Table

## Purpose

Present structured records using native HTML table semantics and an idiomatic React translation of SwiftUI Table. Preserve semantic children for authored documents and use typed column renderers for interactive data.

## Anatomy

A named, focusable horizontal-overflow region contains the table. The forwarded ref targets the table. Data mode composes Text and Button, native selection inputs, disclosure controls, a column-customization disclosure, and localized drag/drop status. This document control owns no glass surface; child controls retain their material behavior.

## Variants

`variant` is automatic, inset, or bordered. `alternatingRowBackgrounds` controls alternating surfaces. `columnHeaders` is automatic, visible, or visually hidden; header semantics remain available. Semantic children and data items/columns are mutually exclusive. Compact presentation defaults to local scrolling; firstColumn is explicit and may use renderCompactRow.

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
| `onHover`, `contextMenu(menuItems:)` | `getRowProps`, `renderRowActions` | Native row events/attributes and caller-composed action controls. Native context-menu previews are intentionally unsupported. |
| SwiftUI compact first-column behavior | `compactPresentation`, `renderCompactRow` | Explicit scroll (default) or firstColumn policy; optional rich compact renderer. Browser container width replaces OS size-class inference. |
| *(web-only; no SwiftUI Table caption initializer)* | `caption` | Native HTML caption, independent of column labels. |
| *(web-only)* | `getRowLabel`, `labels` | Accessible row names (default ID) and localized control/status labels (default English); do not translate data values. |
| *(web-only)* | `children`, native table attributes, `className`, `ref` | Semantic HTML branch and browser integration; ref targets the table. |

Reviewed 2026-11-07 against official Apple root pages and their relevant initializer/modifier links. Durable receipts and the finite coverage inventory are in liquidify-page `content/research/reactify-api-research-2026-11-07.json`; ignored retrieval excerpts are `tmp/refs/table.md`. This is a family-level React adaptation, not a claim to implement every SwiftUI overload or inherited View modifier.

Primary sources: https://developer.apple.com/documentation/swiftui/table ; https://developer.apple.com/documentation/swiftui/tablecolumn ; https://developer.apple.com/documentation/swiftui/disclosuretablerow ; https://developer.apple.com/documentation/swiftui/tablecolumncustomization ; https://developer.apple.com/documentation/swiftui/tablerowcontent ; https://developer.apple.com/documentation/swiftui/tablecolumncontent ; https://developer.apple.com/documentation/swiftui/tablestyle .

## States

Selection: none → selected → unselected, with single or multiple cardinality. Disabled selections ignore requests. Sorting: unsorted → ascending → descending → unsorted; ordinary activation replaces descriptors, Shift retains other descriptors. Expansion: collapsed ↔ expanded, retaining descendant state. Customization: visible ↔ hidden except the last visible column; movable columns exchange places unless either position is locked; flexible widths move between bounded token steps. Drag: idle → choosing target → pending → success/rejected → idle; cancellation returns to idle; invalid/self/descendant targets are disabled.

## Sizes

Not sizable: no control size axis. Width tokens are narrow, regular, medium, wide, extraWide and resolve from existing spacing tokens. Long content scrolls within the component. Parent layout owns available block size. Native text zoom remains supported.

## Interaction

Native dragover and drop use the same row-relative before/on/after position for acceptance. A rejected position never advertises an accepted drop; caller-prevented native events remain caller-owned.

Every public controlled/default pair is mutually exclusive at the TypeScript boundary, including independent secondary state axes. Omitting both retains the documented uncontrolled default; callbacks remain optional in either mode.

controlled: yes
controlled-axis: sortOrder / defaultSortOrder / onSortOrderChange
controlled-axis: expandedRows / defaultExpandedRows / onExpandedRowsChange
controlled-axis: columnCustomization / defaultColumnCustomization / onColumnCustomizationChange

Each axis independently supports controlled and uncontrolled state. Callbacks notify requests; controlled props remain authoritative. The application owns sorting, persistence, mutation of item data, and transfer decoding. Native drag/drop and visible keyboard-accessible move/target controls share the same drop validation. Failed asynchronous drops announce localized failure. Native row handlers can cancel library actions.

## Accessibility

Native caption, th scope, table ref and ARIA attributes are preserved. The region is named only when a caption or caller name exists. Native radio/checkbox selection and disclosure buttons support standard keyboard operation. Sort headers expose aria-sort on the primary sorted column. Width range inputs expose token names as value text. Customization controls have explicit names. Drag/drop status is polite and localized; inaccessible drag-only interactions are never required. No unsupported treegrid claim is made.

## Tokens

--lq-font-size-body, --lq-line-height-body, --lq-font-weight-semibold, --lq-space-1, --lq-space-2, --lq-space-8, --lq-space-12, --lq-space-20, --lq-space-48, --lq-space-64, --lq-color-separator, --lq-color-accent, --lq-color-bg-secondary, --lq-color-bg-tertiary. No inline authored styles. Text and Button own typography and control behavior.

## Platforms

Web adaptation across supported Chromium/WebKit/Firefox engines; native HTML keeps platform input behavior. Compact first-column mode is opt-in rather than silently hiding document data. Native OS transfer type registries and native SwiftUI points are not reproduced.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | keyboard | keyboard | pointer | pointer | pointer |
| iOS | touch | touch | touch | touch | touch |
| iPadOS | touch | touch | keyboard | keyboard | keyboard |

The matrix is an acceptance target; execution evidence is reported separately.

## Acceptance criteria

- Preserve semantic captions, row/column headers, ref forwarding and local overflow.
- Independent selection, sorting, expansion and customization axes notify exactly once per accepted request.
- Collapsing hierarchy retains selected descendants and rejects cyclic/duplicate identities.
- Keep fixed widths fixed and flexible widths within token constraints; respect customization locks.
- Keyboard-accessible move controls exercise the same target validation as pointer drops; external files/text are captured during the drop event.
- Failure feedback is localized and no asynchronous state updates occur after unmount.
- SSR and ordinary imports initialize no highlighter or browser-only work.

## Out of scope

Pagination, virtualization, automatic data sorting/mutation, platform-native transfer registrations, OS context-menu previews, and continuous arbitrary pixel resizing. Semantic HTML children do not opt into data-mode state machinery. Native treegrid keyboard navigation is not claimed; hierarchy uses disclosure buttons in a native table.
