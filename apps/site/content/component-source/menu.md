---
title: Menu
ticket: LQ-722
status: stable
---

# Menu

## Overview

Menu is the sectioned, nestable command menu of `@liquidify/react`. It is
the web analogue of SwiftUI `Menu(_:content:)` / `Menu(content:label:)`
(default `.menuStyle(.automatic)` and `.menuStyle(.button)`): a **visible,
sizable trigger** that, on a plain click/tap (or `Enter` / `Space` /
`ArrowDown` / `ArrowUp` on the focused trigger), presents a Liquid Glass
popover of command rows — labelled and unlabeled **sections**, leading
icons, a **destructive** row role, and **drill-in submenus**.

Menu is the sectioned, nestable member of the Popup-composing menu family
(siblings `ContextMenu` and `ActionSheet`). It never opens a bespoke
portal: it composes the shared `Popup` primitive (portal, anchoring, the
open-state triad, outside-click + `Escape` dismissal, focus restore, and
the `aria-haspopup` / `aria-expanded` / `aria-controls` linkage) and renders
its command rows through the shared internal row primitive, so every menu
in the library reads as one surface.

Menu carries no value — items fire a fire-and-forget `onSelect` and the
menu then dismisses. The only stateful axis it owns is presentation
(`open` / `defaultOpen` / `onOpenChange`).

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `label` | `ReactNode` | — | Fixed trigger text/content (the SwiftUI `Menu(_ title:, content:)` analogue) — **not** a current-value display. |
| `icon` | `ReactNode` | — | Optional leading icon in the trigger's reserved gutter, `aria-hidden`. |
| `items` | `readonly MenuNode[]` | `[]` | The declarative command tree. Each node is a `MenuItem`, `MenuSection`, or `MenuSubmenu`, discriminated by `kind`, and carries a required stable `id` (never an array index). |
| `style` | `"menu" \| "button"` | `"menu"` | Visual style of the trigger. `"menu"` is a plain accent-text trigger with no chrome at rest (`.menuStyle(.automatic)` analogue); `"button"` is a `size`-scaled glass-capsule trigger (`.menuStyle(.button)` analogue). |
| `size` | `"small" \| "regular"` | `"regular"` | Size of the `style="button"` trigger capsule (the SwiftUI `.controlSize(_:)` analogue). `mini` / `large` / `xlarge` are deferred — no authentic reference frame. |
| `disabled` | `boolean` | `false` | Whole-control disable: desaturates the trigger, sets `aria-disabled` + `data-disabled`, removes it from the tab order, and force-closes an open panel. |
| `open` | `boolean` | — | Controlled open state. Passing it switches Menu to controlled mode. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled seed for the open state. |
| `onOpenChange` | `(open: boolean) => void` | — | Fires with the next open state on every open/close path. |
| `placement` | `MenuPlacement` | — | Which side of the trigger the panel sits on. Forwarded to the shared Popup primitive. |
| `aria-label` | `string` | — | Accessible name of the panel (`role="menu"`). Defaults to the trigger's accessible name. |
| `labelProps` | `LabelProps` | — | Per-instance typography override spread last into every row's label. |

Menu extends the shared control base narrowed to `HTMLButtonElement` (the
trigger, the documented semantic root — always attached open or closed,
never the portalled panel), so it also carries `className`, `ref`, and
`asChild`. Unlike most sizable controls, Menu does **not** expose `tint` /
`material` / `perf`: the trigger draws the system accent only, and the
panel's `frosted` glass is a fixed engine detail the component owns (see
[shared props every control carries](/guide/installation#concepts) for the
full base list — Menu narrows it).

### `MenuNode` shapes

```ts
interface MenuItem {
  kind: "item"
  id: string
  label: string
  icon?: ReactNode
  role?: "default" | "destructive"
  onSelect?: () => void
  disabled?: boolean
}

interface MenuSection {
  kind: "section"
  id: string
  label?: string // omit for a divider-only group
  items: readonly MenuNode[]
}

interface MenuSubmenu {
  kind: "submenu"
  id: string
  label: string
  icon?: ReactNode
  items: readonly MenuNode[]
}
```

## Controlled / uncontrolled

Menu's only stateful axis is presentation, not a value — so these recipes
control `open`, not an item selection.

```tsx
// Uncontrolled
<Menu
  label="Actions"
  defaultOpen={false}
  onOpenChange={(open) => console.log("open:", open)}
  items={[
    { kind: "item", id: "copy", label: "Copy", onSelect: copy },
    { kind: "item", id: "delete", label: "Delete", role: "destructive", onSelect: remove },
  ]}
/>

// Controlled
function Example() {
  const [open, setOpen] = useState(false)
  return (
    <Menu
      label="Actions"
      open={open}
      onOpenChange={setOpen}
      items={[
        { kind: "item", id: "copy", label: "Copy", onSelect: copy },
        { kind: "item", id: "delete", label: "Delete", role: "destructive", onSelect: remove },
      ]}
    />
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows —
Menu applies the same convention to `open`.

## Composition recipe

A `style="button"` trigger with a leading icon, a labelled section, an
unlabeled (divider-only) section, and a nested submenu:

```tsx
<Menu
  label="Edit"
  icon={<PencilIcon />}
  style="button"
  size="regular"
  placement="bottom-start"
  items={[
    {
      kind: "section",
      id: "clipboard",
      label: "Clipboard",
      items: [
        { kind: "item", id: "cut", label: "Cut", onSelect: cut },
        { kind: "item", id: "copy", label: "Copy", onSelect: copy },
        { kind: "item", id: "paste", label: "Paste", onSelect: paste },
      ],
    },
    {
      kind: "submenu",
      id: "share",
      label: "Share",
      icon: <ShareIcon />,
      items: [
        { kind: "item", id: "share-message", label: "Message", onSelect: shareViaMessage },
        { kind: "item", id: "share-mail", label: "Mail", onSelect: shareViaMail },
      ],
    },
    {
      kind: "section",
      id: "danger",
      items: [{ kind: "item", id: "delete", label: "Delete", role: "destructive", onSelect: remove }],
    },
  ]}
/>
```

## Fidelity notes

- The submenu is a deliberate render↔platform divergence: v1 targets the
  iOS in-place drill-in visual (the child level replaces the parent level
  in place, with a collapse header restoring the parent row) while
  honouring the APG Menu keyboard + `role`/`aria-*` semantics —
  `aria-haspopup="menu"` + `aria-expanded` on the parent row, `ArrowRight`
  opens it (focusing the first child), `ArrowLeft` closes it (focusing the
  parent).
- The `style="menu"` trigger is a fixed accent-text style with no chrome at
  rest; only `style="button"` draws the `frosted`-glass capsule. This
  mirrors SwiftUI's two `.menuStyle` cases rather than exposing an
  arbitrary variant axis.
- Menu does not expose `tint`, `material`, or `perf` — an orchestrator
  resolution (iOS-faithful-first) closing an open spec question: the
  trigger draws the system accent only, and the panel's glass is an
  engine-owned detail, not a per-instance knob.
- `mini`, `large`, and `xlarge` trigger sizes are deferred — the v1 size
  scale is limited to `small` / `regular` for lack of an authentic
  reference frame.

## Browser notes

Beyond the catalog-wide [browser support](/guide/browser-support) floor:

- The panel portals to `<body>` on client mount only; the very first
  server-rendered (and pre-hydration client) frame emits the trigger alone,
  with `aria-expanded` already reflecting the requested open state.
- Keyboard navigation (`ArrowUp`/`ArrowDown` roving focus, `ArrowRight`/
  `ArrowLeft` submenu drill-in/collapse, `Tab` dismissal) is implemented
  with a single `keydown` listener attached to the portalled panel element,
  so it behaves identically across engines — there is no engine-specific
  visual trade for this component's glass surface.
