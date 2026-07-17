# Liquidify generated catalog

This file is generated from public package exports, TypeScript APIs, component specs, Storybook stories, and documentation status.

## Packages

- @liquidify/glass 0.0.0: CSS/SVG Liquid Glass engine for @liquidify/react — SVG refraction, backdrop blur, gradient specular; no capture, no GPU pass (ADR-0011)
- @liquidify/motion 0.0.0: First-party motion engine for @liquidify glass — spring integrator + shared frame scheduler (ADR-0008). No third-party animation runtime.
- @liquidify/react 0.0.0: React component library rendering Apple's Liquid Glass material with SwiftUI-grade fidelity
- @liquidify/tokens 0.0.0: Design tokens for @liquidify/react — Style Dictionary single source of truth, rem-primary unit policy (ADR-0003)

## Components

- [ActionSheet](/docs/components/action-sheet) (experimental, @liquidify/react/action-sheet): A short list of actions presented in a floating glass panel anchored to the trigger that opened it — the iPad .confirmationDialog form.
- [Alert](/docs/components/alert) (experimental, @liquidify/react/alert): A blocking, centered dialog that interrupts to confirm an action, surface a short message, or collect one small input.
- [Banner](/docs/components/banner) (stable, @liquidify/react/banner): A persistent, in-flow bar that surfaces a short status or notification without blocking the page: a status glyph, a title, an optional secondary message, an optional row of trailing actions, and an optional dismiss control.
- [Button](/docs/components/button) (experimental, @liquidify/react/button): A user-invokable control that performs an immediate action.
- [ColorPicker](/docs/components/color-picker) (stable, @liquidify/react/color-picker): A single control for choosing one colour — the canonical glass colour well.
- [Combobox](/docs/components/combobox) (stable, @liquidify/react/combobox): A user-editable text field a person can type free text into, paired with a filterable list of suggestions that drops down beneath it in a floating frosted-glass panel.
- [ContextMenu](/docs/components/context-menu) (experimental, @liquidify/react/context-menu): An invisible wrapper around arbitrary children (the "source").
- [DatePicker](/docs/components/date-picker) (experimental, @liquidify/react/date-picker): Let a person choose one calendar date from a month grid — the "pick a due date" / "pick a birthday" control.
- [Dialog](/docs/components/dialog) (stable, @liquidify/react/dialog): A blocking, centered modal surface that interrupts the flow to present a title, an optional description or arbitrary body children, an optional accessory well (one small nested control), and a row of action buttons.
- [DisclosureGroup](/docs/components/disclosure-group) (experimental, @liquidify/react/disclosure-group): A disclosure widget: a single tappable header (a label + a trailing chevron indicator) that toggles the visibility of arbitrary content beneath it.
- [Divider](/docs/components/divider) (experimental, @liquidify/react/divider): Draw a thin rule that separates adjacent content — the boundary between two rows in a settings list, two labelled values, or two sections of a card.
- [EmptyState](/docs/components/empty-state) (experimental, @liquidify/react/empty-state): Show something purposeful instead of a blank screen when a list, search, or feed has nothing to render.
- [Form](/docs/components/form) (experimental, @liquidify/react/form): Lay out a settings-style screen as sections of related controls, each with an optional heading and explanatory footnote — "Profile" (name, theme), "Preferences" (notifications, volume) — without hand-building the grouped-card chrome per screen.
- [Gauge](/docs/components/gauge) (experimental, @liquidify/react/gauge): Show a scalar value positioned inside a bounded range (default 0…1) as an arc or bar — a speedometer, a battery, a load meter.
- [GroupBox](/docs/components/group-box) (experimental, @liquidify/react/group-box): Wrap a related cluster of content — account details, a terms toggle, a storage meter — behind one titled, visually-distinct card, so a screen reads as sections rather than an undifferentiated list.
- [Label](/docs/components/label) (experimental, @liquidify/react/label): Pair a leading icon with a title so the two read as one unit — the "gear + Settings" row in a sidebar, the "trash + Delete" row in a context menu, the "star + Favorites" tab.
- [LabeledContent](/docs/components/labeled-content) (experimental, @liquidify/react/labeled-content): Show a label/value pair on one line — "Version … 2.6.0", "Wi-Fi … Liquid-5G" — without inventing a bespoke flex-row per screen.
- [Link](/docs/components/link) (experimental, @liquidify/react/link): A control that opens a URL — the SwiftUI Link .
- [Menu](/docs/components/menu) (stable, @liquidify/react/menu): A visible, sizable trigger that, on a plain click/tap, presents a Liquid Glass popover of command rows — with labelled and unlabeled sections, leading icons, a destructive role, and drill-in submenus.
- [PageControl](/docs/components/page-control) (stable, @liquidify/react/page-control): is the bare dot indicator for a paged collection — the row of neutral dots that shows how many pages exist, which one is current, and lets the user jump between them.
- [Picker](/docs/components/picker) (experimental, @liquidify/react/picker): A single-select control that chooses one value from a discrete set of options.
- [Popover](/docs/components/popover) (stable, @liquidify/react/popover): A floating glass bubble, anchored to the trigger that opened it, that presents free-form content (children) beside the anchor with a caret nub pointing back at it — the web analogue of SwiftUI .popover(isPresented:attachmentAnchor:arrowEdge:content:).
- [ProgressIndicator](/docs/components/progress-indicator) (experimental, @liquidify/react/progress-indicator): A read-only status indicator that conveys either ongoing progress of unknown duration (indeterminate, circular spinner) or a known fraction of completion (determinate, linear bar).
- [SearchField](/docs/components/search-field) (stable, @liquidify/react/search-field): A user-editable control for entering a search query, with a leading magnifier glyph, an in-field clear affordance, an optional outer cancel button while active, and an optional scope bar (a segmented single-select) beneath the field — the canonical glass search field.
- [SegmentedControl](/docs/components/segmented-control) (experimental, @liquidify/react/segmented-control): A horizontal track of 2–N mutually-exclusive segments where exactly one is selected — the canonical glass segmented picker.
- [ShareLink](/docs/components/share-link) (experimental, @liquidify/react/share-link): A user-invokable control that shares content — the SwiftUI ShareLink.
- [Sheet](/docs/components/sheet) (experimental, @liquidify/react/sheet): A modal surface presented from the bottom edge of the viewport that the consumer fills with arbitrary content.
- [Slider](/docs/components/slider) (experimental, @liquidify/react/slider): A user-draggable control for choosing a single number within a bounded range — the canonical glass slider.
- [Stepper](/docs/components/stepper) (experimental, @liquidify/react/stepper): A user-tappable control for incrementing or decrementing a numeric value by a fixed step — the canonical glass stepper.
- [Tabs](/docs/components/tabs) (stable, @liquidify/react/tabs): A control that presents several mutually-exclusive views and lets the user switch between them by tapping a labelled tab — the canonical glass tab bar.
- [Text](/docs/components/text) (experimental, @liquidify/react/text): Render styled body, heading, caption, and label text with SwiftUI-grade typographic fidelity.
- [TextEditor](/docs/components/text-editor) (stable, @liquidify/react/text-editor): A user-editable control for entering freeform multi-paragraph text — the canonical glass long-form editor.
- [TextField](/docs/components/text-field) (experimental, @liquidify/react/text-field): A user-editable control for entering freeform text — the canonical glass input field.
- [Toggle](/docs/components/toggle) (experimental, @liquidify/react/toggle): A user-flippable control for a single boolean setting — the canonical glass switch.
- [Tooltip](/docs/components/tooltip) (stable, @liquidify/react/tooltip): A short glass label that floats next to a trigger while the pointer hovers it or the trigger holds keyboard focus, describing that trigger — the web analogue of SwiftUI's .help(:) (macOS / iPadOS-with-pointer) and UIKit's UIToolTipInteraction (iPadOS 16+).
