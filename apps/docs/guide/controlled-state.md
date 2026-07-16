# Controlled state

Every value-bearing control (Toggle, Slider, Picker, TextField, DisclosureGroup,
Sheet, …) exposes **one fixed state API** (ADR-0015): a controlled value, its
uncontrolled seed, and `onChange`. Learn the shape once and reuse it across the
whole catalog.

- Boolean controls use the `checked` / `defaultChecked` pair (e.g. Toggle).
- Everything else uses `value` / `defaultValue` (e.g. Slider, Picker, TextField).
- `onChange` is always present, in both modes.

Non-value controls (Button, Divider, …) carry no state triad — they aren't
value-bearing, so there's nothing to control.

## The mode switch: `value !== undefined`

Mode is resolved **on every render** from whether the controlled prop is
`undefined`:

- Pass `value` (or `checked`) → the component is **controlled**. It never
  copies your value into internal state; the rendered value follows your prop
  synchronously, and the component only ever *requests* a change via
  `onChange` — you decide whether to accept it by feeding the new value back in.
- Omit it (`undefined`) → the component is **uncontrolled**. It manages its
  own internal state, seeded once from `defaultValue` / `defaultChecked` on
  first render. Later changes to the `default*` prop are ignored — it is a
  seed, not a live value.

Switching between the two modes after mount is unsupported and warns in
development (the same rule React's own `<input>` follows).

## Uncontrolled — the default path

```tsx
<Toggle defaultChecked aria-label="Wi-Fi" onChange={(on) => track("wifi", on)} />
```

The component owns the boolean; `onChange` is a notification, not a request
you need to satisfy.

## Controlled — you own the value

```tsx
function WifiRow() {
  const [on, setOn] = useState(false)
  return <Toggle checked={on} onChange={setOn} aria-label="Wi-Fi" />
}
```

`onChange` fires with the accepted next value in **both** modes, exactly once
per accepted request — so the same handler shape works whether you end up
controlling the component or not. A request your app rejects (e.g. a `Toggle`
disabled mid-flip, or a value your validation vetoes) is simply not fed back
into `value`/`checked`, and the control stays at its previous rendered value.

## Functional updates

The setter you pass to `onChange` may be invoked with the next value directly,
so the common case is a plain state setter (`setOn`, `setValue`, …) — no
special-casing needed for controlled vs. uncontrolled callers.

## Choosing one

- Default to **uncontrolled** (`defaultChecked` / `defaultValue`) unless you
  need to read or drive the value from outside the control — it's less code
  and matches the component's own default render path.
- Reach for **controlled** when a sibling, a form library, or a network round
  trip needs to be the source of truth for the value.
