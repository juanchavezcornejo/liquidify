---
title: Combobox
ticket: LQ-750
status: stable
---

# Combobox

## Overview

Combobox is the editable field-plus-suggestions control of
`@liquidify/react`. It has no first-class SwiftUI analogue — SwiftUI ships the
select-only `Picker` and the free-text `TextField`, but not the pairing — so
it is design-driven from Apple HIG *Combo Boxes* and AppKit's `NSComboBox`
naming surface, wired to the WAI-ARIA editable-combobox pattern.

A person can type free text into the glass field **and** pick from a
filterable list of suggestions that drops down beneath it in a frosted glass
panel. Choosing a suggestion fills the field; typing a value the list does
not contain is still accepted and committable. The defining interaction
divergence from Picker's menu: DOM focus never leaves the input — option
navigation moves only `aria-activedescendant`.

Filtering is case-insensitive **substring** matching by default
(`autocomplete="list"`); `"both"` adds an inline completion tail (the AppKit
`completes` behaviour); `"none"` keeps a static, unfiltered list. With zero
matches the popup simply stays closed — the field keeps working as free text.

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `items` | `readonly ComboboxItem[]` | — | The suggestion collection (`{ id, value, label? }` — `id` is the required consumer-supplied stable identity). Never JSX children. |
| `value` | `string` | — | Controlled field text (`value !== undefined` switches to controlled mode). |
| `defaultValue` | `string` | `""` | Uncontrolled seed for the field text. |
| `onChange` | `(next: string) => void` | — | Fires the next full string on every edit and on commit. |
| `open` | `boolean` | — | Controlled popup presentation. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled seed for the popup presentation. |
| `onOpenChange` | `(open: boolean) => void` | — | Fires on every open/close path; suppressed while `disabled`. |
| `onSelect` | `(item: ComboboxItem) => void` | — | Fires only when a list option is committed (not on free-text commit). |
| `autocomplete` | `"list" \| "both" \| "none"` | `"list"` | Completion behaviour, mapped 1:1 to `aria-autocomplete`. |
| `placeholder` | `string` | — | Secondary-gray prompt when empty; not a substitute for the accessible name. |
| `visibleItemCount` | `number` | — | Visible-row cap before the panel scrolls. |
| `disabled` | `boolean` | `false` | Native `disabled` on the input; dims, leaves tab order, hard-suppresses open. |
| `ref` | `Ref<HTMLInputElement>` | — | Forwarded to the native `<input type="text">` — the primary interactive element. |

See also the [shared props every control carries](/guide/installation#concepts) —
the list above covers only what Combobox adds or narrows.

## Controlled and uncontrolled

Uncontrolled — the component owns the text; read commits through `onChange`:

```tsx
import { Combobox } from "@liquidify/react"

const FRUIT = [
  { id: "apple", value: "Apple" },
  { id: "banana", value: "Banana" },
  { id: "cherry", value: "Cherry" },
]

<Combobox aria-label="Favourite fruit" items={FRUIT} placeholder="Choose or type…" />
```

Controlled — the parent owns the text (`value !== undefined`); every edit and
commit reports through `onChange` without internal mutation:

```tsx
const [fruit, setFruit] = useState("")

<Combobox aria-label="Favourite fruit" items={FRUIT} value={fruit} onChange={setFruit} />
```

## Composition

Distinguish a picked option from committed free text with `onSelect` (fires
only for list commits) beside `onChange` (fires for both):

```tsx
<Combobox
  aria-label="Assignee"
  items={people}
  autocomplete="both"
  onChange={setQuery}
  onSelect={(person) => assignTo(person.id)}
/>
```

## Fidelity notes

Design-driven: the field body is the TextField-family regular-glass rounded
rect (not SearchField's pill) with a trailing out-of-tab-order disclosure
chevron; the suggestions panel is the shared frosted Popup surface, visually
identical to the Picker-menu panel, seated to the full field width
(NSComboBox behaviour). The committed option carries a leading checkmark;
the active row a subtle fill — never colour alone.

## Browser notes

Behavior verified in Chromium, WebKit, and Firefox. The native `<input>`
supplies IME, caret, and selection behaviour; `aria-activedescendant` drives
option navigation without moving focus. A forced-colors focus ring is
restored explicitly (WCAG 2.4.7).
