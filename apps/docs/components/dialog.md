---
title: Dialog
ticket: LQ-748
status: stable
---

# Dialog

## Overview

Dialog is the generic modal-dialog container of `@liquidify/react`. It is
the web analogue of the SwiftUI `.alert(_:isPresented:actions:message:)`
presentation family, generalised to the WAI-ARIA **dialog (modal)** pattern:
a blocking, centered glass card that interrupts the flow to present a
**title**, an optional **description** or arbitrary body `children`, an
optional accessory well (one small nested control), and a row of role-coded
**action** buttons.

Dialog composes the shared `Overlay` scaffold (scrim, centering, focus trap,
`inert` background, dismissal) with the shared `Modal` dialog card
(`role="dialog"`, `aria-modal`, aria auto-wiring) and fills the card slots. It
is the **public promotion of the internal shared `<Modal>` primitive** — the
generic titled modal container of which `Alert` is the rigid preset. Where
`Alert` maps SwiftUI `.alert` 1:1 (single-string `message`, pinned card
width, no size axis), Dialog opens the same scaffold up: arbitrary
`children` as the body, an optional accessory slot, and a public `size` axis.

Dialog is a **presentational surface** — the consumer may choose the card's
glass `material` and its `size`, unlike an interactive control whose material
is fixed. It is **not value-bearing**: Dialog threads no `value`/`checked`;
any nested accessory (e.g. a `TextField` in the accessory well) owns its own
value.

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `title` | `string` | — (required) | The dialog title; the `aria-labelledby` target. Always present. |
| `description` | `string` | `undefined` | Optional secondary description; the `aria-describedby` target. Renders in `Modal.Body`. |
| `children` | `ReactNode` | `undefined` | Arbitrary body content — the generic-Dialog superset over Alert's single-string `message`. When `description` is also supplied, `children` renders in the accessory well instead of the body. |
| `actions` | `readonly DialogAction[]` | — (required) | The action buttons. Exactly two lay out side by side (`data-layout="row"`); one or three+ stack full-width in declaration order. Rows key by each action's `id`; a duplicate `id` or an empty collection is a dev-time error. |
| `labelProps` | `LabelProps` | `undefined` | Per-instance typography override for the title, spread last over the computed default (ADR-0028). |
| `descriptionProps` | `LabelProps` | `undefined` | Per-instance typography override for the description, spread last over the computed default. |
| `size` | `"small" \| "regular" \| "large"` | `"regular"` | The card width — Dialog's public differentiator from `Alert` (which pins the card to `small`). |
| `open` | `boolean` | `undefined` | Controlled open state. Passing it switches Dialog to controlled mode. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled seed for the open state. |
| `onOpenChange` | `(open: boolean) => void` | `undefined` | Fires with the next open state on every close path (action, Escape, scrim). |
| `dismissible` | `boolean` | `true` | Whether Escape / a scrim tap dismiss the dialog (forwarded to `Overlay`). |

`DialogAction` (each entry in `actions`):

| Field | Type | Description |
| ----- | ---- | ----------- |
| `id` | `string` | Stable, consumer-supplied identity — the React key and collection identity, never derived from `role`/`label`. Required; a duplicate is a dev-time error. |
| `label` | `string` | The visible button label (also its accessible name). |
| `role` | `"default" \| "cancel" \| "destructive"` | Semantic role: `default` (plain), `cancel` (the Escape/scrim dismiss default), `destructive` (red label). Defaults to `default`. |
| `onPress` | `() => void` | Runs when the action is activated; the dialog then closes exactly once. |
| `disabled` | `boolean` | Disable the action — dimmed, not focusable, not activatable (SwiftUI `.disabled`). |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`, `material`, `perf`) — Dialog does not carry `tint` or
`asChild`. `ref` forwards a `Ref<HTMLDivElement>` to the `role="dialog"` card
— attached while open, `null` while closed.

## Controlled / uncontrolled

Dialog is not value-bearing (no `value`/`checked`), but its **open state**
follows the same controlled/uncontrolled triad as every other presentation
component (ADR-0015):

```tsx
// Uncontrolled — Dialog owns its own open state after mount
<Dialog
  defaultOpen={false}
  title="Delete file?"
  description="This can't be undone."
  actions={[
    { id: "cancel", label: "Cancel", role: "cancel" },
    { id: "delete", label: "Delete", role: "destructive", onPress: remove },
  ]}
/>

// Controlled — the consumer drives open/close
function Example() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Delete file?"
      description="This can't be undone."
      actions={[
        { id: "cancel", label: "Cancel", role: "cancel" },
        { id: "delete", label: "Delete", role: "destructive", onPress: remove },
      ]}
    />
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` (here, `open !== undefined`) convention every
value-bearing control follows.

## Composition recipe

A rename dialog with a nested accessory control — the `description` +
`children` combination routes `children` into the accessory well instead of
the body:

```tsx
function RenameDialog() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("Untitled")

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Rename"
      description="Enter a new name for this file."
      size="regular"
      actions={[
        { id: "cancel", label: "Cancel", role: "cancel" },
        { id: "save", label: "Save", onPress: () => save(name) },
      ]}
    >
      <TextField
        variant="prominent"
        value={name}
        onChange={setName}
        aria-label="Name"
      />
    </Dialog>
  )
}
```

## Fidelity notes

- The demo-app ships no distinct "Dialog" screen — its only centered
  modal-card render is the Alert screen, from which this component borrows
  its render truth and SwiftUI naming surface. Dialog generalises that render
  with an arbitrary body and a public `size` axis.
- The `cancel` role renders neutral weight (not bold), matching the captured
  render rather than the historical Alert idiom.
- Glass lives on the card only — never the scrim, the tonal action pills, or
  the accessory well. Action pills and the accessory well share a solid
  tonal fill with `backdrop-filter`/`box-shadow` removed, so they read flat
  against the glass card rather than glass-on-glass.
- The enter/exit scale-fade motion is inferred from Overlay + HIG, not from a
  captured mid-transition frame; `prefers-reduced-motion: reduce` collapses
  it to an instant show/hide.
- `fullscreen` / `dynamic` card widths are not surfaced on Dialog's `size`
  axis — that range belongs to `Sheet`.

## Browser notes

- Initial Playwright coverage captures the open two-button dialog
  (destructive + cancel) at `size="regular"` on Chromium across the five
  viewport widths, plus `focused` and `action-disabled` per-state baselines.
  The light+dark scheme split, the `size` sweep, and device-emulated
  `ios`/`ipados` projects are a v0.1 follow-up.
- No engine-specific visual trade beyond the catalog-wide
  [browser support](/guide/browser-support) floor.
