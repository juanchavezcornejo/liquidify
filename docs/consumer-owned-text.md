# Consumer-owned text

Liquidify renders consumer text and semantics. It does not supply user-facing words, translate content, format dates or values, or turn internal identifiers into spoken text. This is a breaking API contract.

Provide the language, casing, punctuation and full action names your application needs. Existing `label`, `labels`, children and formatting callbacks remain content inputs. `Label` and `LabeledContent` remain presentation components. A text object is input data, not a localization provider.

## Names and feature text

Custom controls without a content-derived name require `aria-label` or `aria-labelledby`: DatePicker, PageControl, Slider, Picker, Stepper, SegmentedControl, ProgressIndicator, Sheet, ContextMenu and Popover. Tabs requires naming in tablist mode. Button and Link retain their explicit required `aria-label` contracts. Native input and textarea controls continue to support associated HTML labels. Optional landmark names are passed through without invented defaults.

Required strings and callback results must be nonblank. Liquidify checks required consumer text in all builds and throws a `TypeError` identifying the missing field. It preserves supplied strings verbatim. It does not resolve external naming references during server rendering; the browser resolves those references. Applications must ensure referenced elements exist and have meaningful content.

| Component | Migration |
| --- | --- |
| Button | Supply `loadingLabel` when the built-in loading spinner can render. |
| ShareLink | Supply `aria-label`; supply children for visible text. Omitting children retains only the decorative default glyph. |
| TextField | Supply nonblank `clearLabel` when `clearable` can be true. Invalid values throw rather than hiding the feature. |
| ContextMenu, Popover | Supply `aria-label` or `aria-labelledby`. |
| Banner | Supply `dismissLabel` unless dismissal is disabled. |
| NavigationStack | Supply `backLabel` unless a custom or explicitly hidden `backButton` replaces it. |
| NavigationSplitView | Supply `skipLinkLabel` and names for configured standard sidebar, compact back, modal close and minimized-navigation controls. Optional column and bar names have no defaults. |
| ExpandableBarRegion | Supply both `actionLabels.expand` and `actionLabels.close`. |
| Stepper | Supply complete `incrementLabel` and `decrementLabel` names; they are no longer suffixes of the root name. |
| PageControl | Supply `getPageLabel(index, count)`. |
| CodeBlock | Supply `filename` or `labels.code`. When copying is enabled, also supply `labels.copy`, `labels.copied` and `labels.copyFailed`. |
| Sheet | Multiple effective detents require `resizeLabel` and `getResizeValueText(vh)`. The callback receives viewport percent, for example 50 or 100. |
| Gauge | Supply string `currentValueLabel` or `aria-valuetext`. Rich or numeric value labels need explicit `aria-valuetext`. The same consumer text provides the forced-colors fallback; no range sentence is assembled. |

Disabled features require no unrelated text. Explicit selection and customization flags are checked by TypeScript. Data-dependent Table features and effective Sheet detents are also checked at runtime. Conditional requirements are described in API notes rather than represented as universally required fields.

## DatePicker

Remove `locale` and `calendar`. Supply all fields of `labels` and all seven `DatePickerFormatters` callbacks: `monthYearLabel`, `monthName`, `weekdayAbbr`, `weekdayLong`, `dayLabel`, `yearLabel` and `fullDateLabel`. Month indices are 0–11; weekday indices are Sunday 0–Saturday 6. Date arguments are defensive copies. Callbacks preserve their output casing and do not change Gregorian navigation or selection.

`firstDayOfWeek` remains an explicit numeric layout option and defaults to 0. Your application may use `Intl` or its own formatting service to implement the callbacks. Provide the same formatting and initial date on server and client.

## Table

`labels` has no defaults. Supply only text needed by enabled features:

| Feature | Required fields |
| --- | --- |
| Selection | `selection`, `selectRow`; multiple selection adds `selectAll`. |
| Hierarchy | `expandRow`, `collapseRow`. |
| Column customization | `columns`, `showColumn`, `moveColumn`, `resizeColumn`, `columnWidthValueText`. |
| Row action column | `actions`. |
| Drag source | `actions`, `moveRow`, `dropRow`, `cancelMove`, `moving`, `dropRejected`. |
| Drop handling | `actions`, `dropSucceeded`, `dropRejected`. |

Selection, hierarchy and drag sources also require `getRowLabel`. Row IDs are identity, not fallback names. `columnWidthValueText(width, columnLabel)` supplies the complete spoken width value; internal tokens such as `extraWide` are never used automatically as text. Sort controls use the consumer column label with `aria-sort`; their graphics are decorative.

## Enforcement

`pnpm check:consumer-text` checks shipped React, glass, motion and token runtime source and CSS. Its AST checks cover visible text, accessible text attributes, constants and imported helpers, defaults, sentence construction and locale formatting. Regression tests exercise omitted and blank inputs, feature requirements, callback output, SSR, state preservation and browser accessibility names.

Technical strings, developer errors, documentation prose, test content and application examples are permitted. Native numeric ARIA values remain numeric semantics. Consumer-provided content can contain any language; the gate does not classify languages or ban words throughout the repository.
