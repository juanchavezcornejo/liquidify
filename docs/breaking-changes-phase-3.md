# Phase 3 breaking changes — Button · Link · TextField · Toggle

Wave-1 of the Phase 3 component migration (charter: `docs/api-conventions.md`;
audit: `docs/audit-2026-07-unified.md` §14). These are **breaking** public-API
changes; the library is v0 with no back-compat shims (charter Scope). Each table
is derived from `git diff 52ec793..HEAD` for that component's files plus its
`spec.md` migration notes.

Kinds: **rename** (same behaviour, new name/attribute), **removal** (surface
deleted), **behavior** (same name, changed runtime contract).

---

## Button

| Old API | New API | Kind | Migration note |
| --- | --- | --- | --- |
| *(no activation callback — `onClick` only)* | `onPress?: () => void` | behavior (addition) | Primary, payload-free activation (charter §1). Fires at most once per interaction, after `onClick` when it did not cancel. Prefer it over `onClick` for "the user invoked this". |
| `onClick?: (event: MouseEvent<HTMLElement>) => void` | native arm `onClick?: (event: MouseEvent<HTMLButtonElement>) => void`; `asChild` arm `onClick?: (event: MouseEvent<HTMLElement>) => void` | behavior + narrowing | Demoted to a documented native escape hatch. Now typed per-arm (charter §4). Fires FIRST; `event.preventDefault()` here suppresses `onPress`, the internal glass "pop", and (in `asChild`) the child's own handler (charter §1 rule 3). Consumers reading the event on a native button get the narrower `HTMLButtonElement` type. |
| `asChild` merges surface; `ref` / `onClick` typed `Ref<HTMLElement>` / `MouseEvent<HTMLElement>` on both arms | `ButtonProps \| ButtonAsChildProps` discriminated on `asChild`; native arm `ref?: Ref<HTMLButtonElement>`, `asChild` arm `ref?: Ref<HTMLElement>` | behavior (type) | `ref` narrows to the concrete rendered element (charter §4). Code that relied on the widened `Ref<HTMLElement>` in the native (non-`asChild`) case must retype to `Ref<HTMLButtonElement>`. |
| *(disabled dimming via ad-hoc selector)* | `data-disabled` stamped on the root; CSS dims on `[data-disabled]` | rename (styling hook) | Single tokens-only disabled hook shared across the catalog (charter §3/§9). |
| exports: `ButtonProps, ButtonRole, ButtonSize, ButtonVariant` | + `ButtonAsChildProps` | addition | New exported member of the discriminated union. |

Button is a value-less command control: it has **no** `onChange` and **no**
`labelProps` (documented token-parity case).

---

## Link

| Old API | New API | Kind | Migration note |
| --- | --- | --- | --- |
| `LinkProps extends SizedControlProps, TintableControlProps` (single interface) | `LinkProps = LinkNavigationProps \| LinkActionProps` discriminated on `href` | behavior (type) | Navigation arm (`href` present) targets `HTMLAnchorElement`; action arm (no `href`) targets `HTMLButtonElement`. `ref` and `onClick` narrow per arm (charter §1/§4). Passing action-only props alongside `href` is now a type error. |
| `onPress?: (event: MouseEvent<HTMLElement>) => void` — alias of `onClick`, **both fire** | `onPress?: () => void` — payload-free semantic activation, fires once | behavior | Link stops co-firing (audit §7 Link row). `onPress` is no longer an event-bearing `onClick` alias; it is the semantic activation and fires AFTER `onClick`, suppressed when `onClick` calls `event.preventDefault()`. Consumers relying on the double-fire or on the `MouseEvent` argument to `onPress` must move event handling to `onClick`. |
| `onClick?: (event: MouseEvent<HTMLElement>) => void` | typed per mode: `MouseEvent<HTMLAnchorElement>` (navigation) / `MouseEvent<HTMLButtonElement>` (action) | behavior (type) | Documented native escape hatch; `preventDefault()` suppresses `onPress` and default navigation (charter §1 rules 2–3). |
| disabled dims via `.lq-link[aria-disabled="true"]` | disabled stamps `data-disabled`; CSS dims on `.lq-link[data-disabled]` | rename (styling hook) | `aria-disabled` stays the AT semantic only; `[data-disabled]` is the shared styling hook (charter §3/§9). Action mode uses native `disabled` (Shape N, no `aria-disabled`). |
| `LinkVariant` not exported | `LinkVariant` exported from barrel | addition | Plus `LinkActionProps`, `LinkNavigationProps` exported. |

---

## TextField

| Old API | New API | Kind | Migration note |
| --- | --- | --- | --- |
| `display?: "fill" \| "fit"` (stamped as `data-display`) | `distribution?: "fill" \| "fit"` (stamped as `data-distribution`) | rename | The fill/hug axis now has one catalog-wide name, `distribution` (charter §5; `NSSegmentedControl.Distribution` pedigree). `display` collided with the CSS property. Rename both the prop and any `[data-display]` CSS/test selectors to `[data-distribution]`. |
| `TextFieldProps` flat interface with `secure`, `multiline`, `sizing` all optional together | `TextFieldProps = TextFieldSingleLineProps \| TextFieldMultilineProps` discriminated on `multiline` | behavior (type) | A behavioural mode is a union, not a variant value (charter §6 rule 2). `multiline: true` renders `<textarea>` and narrows `ref` to `Ref<HTMLTextAreaElement>`. `secure` is single-line only; combining `secure` with `multiline` is now a type error. `sizing` is multiline only, and `data-sizing` is stamped only when `multiline` (previously stamped meaninglessly on every field — audit §6.6 P2). |
| *(no native form passthroughs)* | `autoComplete?`, `inputMode?`, `readOnly?`, `maxLength?`, `minLength?` | addition | React-DOM camelCase native passthroughs (audit §6.6 P1.6). `readOnly` hard-suppresses `onChange` in the component, not only via the native attribute (charter §3). |
| exports: `LineLimit, TextFieldProps, TextFieldSizing, TextFieldVariant` | + `TextFieldSingleLineProps`, `TextFieldMultilineProps` | addition | New exported members of the discriminated union. |

TextField has **no** `labelProps` (charter §2 rule 5 token-parity case).

---

## Toggle

| Old API | New API | Kind | Migration note |
| --- | --- | --- | --- |
| `ToggleProps extends TintableControlProps` — no `size` axis | `size: ToggleSize` (`Extract<Size, "small" \| "regular">`, default `"regular"`) | behavior (addition) | New size axis; `mini`/`large`/`xlarge` excluded (Apple ships no large switch). `data-size` is stamped **unconditionally** on the root (Button pattern), so both values are always addressable in CSS/tests. |
| *(internal `onClick` wiring only — no public prop)* | `onClick?: MouseEventHandler<HTMLButtonElement>` | behavior (addition) | Documented native escape hatch (charter §1). Fires before the internal flip on every click event (pointer tap, Space); `event.preventDefault()` suppresses the flip and `onChange`. Toggle has **no** `onPress` — its activation IS the value change (charter §1 rule 4). |
| `onChange` fired on every requested flip | `onChange` fires at most once per **effective** flip | behavior | Cancelled gestures, same-side settles, repeated same-value requests, and disabled interaction now emit nothing (audit §7). A plain pointer tap defers its commit to the trailing click event. Consumers counting `onChange` calls per gesture may see fewer emissions. |
| *(disabled dimming via ad-hoc selector)* | `data-disabled` stamped; native `disabled`, no `aria-disabled` (Shape N) | rename (styling hook) | Full-suppression disabled semantics keyed on `[data-disabled]` (charter §3). |
| exports: `ToggleProps` | + `ToggleSize` | addition | New exported size-axis type. |

---

### Verification

- Full `@liquidify/react` unit suite: 1724 passing (63 files).
- Per-component: Button 87, Link 60 (+ ShareLink 27), TextField 104, Toggle 84.
- `pnpm run check --stage pre-commit` over all merged files: green.


---

# Phase 3 breaking changes — Wave 2: Alert · ContextMenu · Sheet

Wave-2 of the Phase 3 component migration (charter: `docs/api-conventions.md`;
audit: `docs/audit-2026-07-unified.md`). Same terms as Wave 1: **breaking**
public-API changes on a v0 library with no back-compat shims. Merged onto
`LQ-audit-phase-3-4` from `wf/phase3-alert`, `wf/phase3-context-menu`, and
`wf/phase3-sheet`.

## Alert

| # | Prop / shape | Before | After | Kind | Consumer migration |
|---|---|---|---|---|---|
| 1 | `ref` | `ref?: Ref<HTMLElement>` (inherited default `E = HTMLElement`) | `ref?: Ref<HTMLDivElement>` — `AlertProps extends PresentationalProps<HTMLDivElement>` (charter §4; target = Modal glass card, `role="dialog"`, a `<div>`) | type-breaking | Retype any `useRef<HTMLElement>()`/`RefObject<HTMLElement>` bound to Alert to `HTMLDivElement`. Runtime target unchanged (already the dialog card). |
| 2 | `AlertAction.id` | absent; rows keyed internally by `` `${role}:${label}` `` | **`id: string` required** on every action; React key derives from `id` (charter §8 rule 2 + §16.6 collection identity; fixes audit §6.5) | source-breaking | Add a stable, unique `id` to every `AlertAction`. Two actions may now share a `label` without colliding. |
| 3 | Collection keying (behavior) | duplicate labels collide (last wins / key clash) | duplicate labels supported; identity is `id`, label-independent (§8 collection contract) | behavior | None beyond #2; previously-broken duplicate-label alerts now render both rows. |
| 4 | `labelProps` | absent | **add** `labelProps?: LabelProps` (shared `Pick<TextProps,…>` from `shared/text-label`), spread last into the title `Text` via `TextLabel` (charter §2) | additive | Optional. |
| 5 | `messageProps` | absent | **add** `messageProps?: LabelProps`, spread last into the message `Text` via `TextLabel` (charter §2 rule 3) | additive | Optional. |
| 6 | `tint` | — | type-rejected (Alert is tint-free; actions use the role palette) | already-resolved | `PresentationalProps` is already tint-free; recorded here only to lock the P0.B6 contract. Recolor via action `role`. |
| 7 | Dismiss-path invariant (behavior, dev-only) | silent: `actions={[]}` + `dismissible={false}` (or all-disabled + `dismissible={false}`) = unescapable focus-trapped modal | dev-mode `console.error` when no dismiss path exists (empty `actions`, or `dismissible === false` with no enabled action); production render unchanged (fixes audit §7 Alert P2 medium) | behavior (dev warning) | Provide ≥1 action; if `dismissible={false}`, keep ≥1 enabled action. |
| 8 | `children` role | undocumented | declared `children role: accessory` in TSDoc + spec anatomy (charter §8) | doc/contract | None. |

---

## ContextMenu

| Change | Before | After | Kind | Driver |
| --- | --- | --- | --- | --- |
| `ref` target | forwarded to `Popup.Content` panel (`role="menu"`), **`null` while closed** | forwarded to the **source host** `.lq-context-menu-source` — always attached, open or closed | breaking (runtime retarget) | charter §4 applicability row (ContextMenu → source host) + rule 2 semantic-root policy |
| `ref` type | inherited bare `Ref<HTMLElement>` | narrowed to `Ref<HTMLDivElement>` | breaking (type narrow) | charter §4 rule 1 (concrete element everywhere) |
| `ContextMenuItem.id` | absent; rows keyed internally by `` `${role ?? 'default'}:${label}` `` | **required** `readonly id: string`; rows keyed by `id`; duplicate `id` throws in dev | breaking (new required field) | §16.6 collection identity + P1.5 key collision + §8 collection contract |
| `tint` prop | inherited-and-ignored on the base (P0.B6) | not on the surface — `tint=` is a **type error** (base already tint-free; lock it) | breaking (type-reject) | P0.B6 |
| Panel `aria-label` | hardcoded `"Context menu"`, non-overridable | `aria-label?: string` prop, default `"Context menu"`, forwarded to `Popup.Content` | additive (prop) + spec-truth fix | §7 A medium + spec §Accessibility 156-157 |
| `labelProps` | none | `labelProps?: Pick<TextProps, "variant"\|"weight"\|"color"\|"tint"\|"tracking"\|"transform"\|"italic"\|"lineHeight"\|"wrap">`, applied uniformly to every item label | additive (seam) | charter §2 applicability row (ContextMenu **add**, rule 4) |
| Source host `disabled` attr | renders invalid `disabled=""` on the `<div>` via `Popup.Trigger asChild disabled` | no `disabled` attribute on the non-form source host | behavioral fix | P0.B4 (shared Slot repair, verified here) |
| `activeIndex` initial state | seeds to literal `0`, then a `useEffect` corrects to first-enabled (transient disabled-item focus window) | lazy initializer seeds directly to `items.findIndex(enabled)` (`-1` if all disabled) — no transient frame | behavioral fix (no public-shape change) | §7 A (activeIndex seeds to 0) |

Prop **names** are unchanged: `children` (role `trigger`), `items`, `preview`, `placement`, `open`/`defaultOpen`/`onOpenChange`, `material`/`perf`/`className`, and item `label`/`icon`/`role`/`onPress`/`disabled` all already match the charter and the SwiftUI `.contextMenu` vocabulary. Item activation is already `onPress` (charter §1 — conforms). Nothing renames; the breaks are a ref retarget, a required `id`, a `tint` removal, and additive seams.

---

## Sheet

| # | Change | Old surface / behaviour | New surface / behaviour | Kind | Consumer impact |
|---|--------|-------------------------|--------------------------|------|-----------------|
| 1 | Ref type narrowed | `ref?: Ref<HTMLElement>` (inherited `PresentationalProps`) | `ref?: Ref<HTMLDivElement>` (`PresentationalProps<HTMLDivElement>`) | Type breaking (charter §4) | Consumers binding `RefObject<HTMLElement>` must retype to `HTMLDivElement`; source-compatible for correctly-annotated / callback refs. Runtime target unchanged (the glass dialog card). |
| 2 | Drag gesture owner | Whole card (`onPointerDown` on `.lq-sheet`) resizes — pointer-down anywhere (content, inputs, buttons, scroll) starts a resize | A dedicated top pan region (`.lq-sheet-handle` strip) owns the gesture; pointer-down on `.lq-sheet-content` does nothing | Behavioural breaking (§6.4) | Content is now interactive without triggering resize; drags must originate on the handle strip. |
| 3 | Drag-to-dismiss now honours `dismissible` | Over-drag past the smallest detent always closes (bypassed `dismissible`) | Over-drag closes only when `dismissible !== false`; a non-dismissible sheet snaps back to the smallest detent and stays open | Behavioural breaking (§6.4) | `dismissible={false}` sheets can no longer be closed by a drag (parity with Escape/scrim). |
| 4 | Handle strip always rendered as pan region | `dragIndicator="hidden"` removed the `.lq-sheet-handle` node entirely | `.lq-sheet-handle` (pan region) is always present; only the grabber pill `.lq-sheet-grabber` toggles with `dragIndicator` | DOM/behavioural breaking (§6.4) | Selectors asserting `.lq-sheet-handle` absent under `hidden` break; top edge stays draggable without a visible pill (Apple-faithful). |
| 5 | Drag lifecycle hardened | `pointermove`/`pointerup` added on `window` in the pointerdown handler, removed only in `onUp` | Pointer capture + `pointerId` tracking; terminate on `pointerup`/`pointercancel`/`lostpointercapture`/window `blur`/close/unmount via effect-based teardown | Behavioural (bugfix, §6.4) | No stale-closure listener leak on unmount/cancel; interrupted drags end cleanly. |

**Obsolete tests deleted + replaced (charter §"convention change → breaking, new failing test beside a deleted obsolete one"):**
- DELETE unit `"is draggable from the body even with the indicator hidden (no handle rendered)"` (asserted `.lq-sheet-handle` absent) → REPLACE with handle-is-present-and-draggable-when-hidden test.
- RETARGET (delete + rewrite) all drag unit tests that `firePointer("pointerdown", …)` on `card()` → fire on `.lq-sheet-handle`; add a body-pointer-down-is-inert test.
- UPDATE ref test generic `createRef<HTMLElement>()` → `createRef<HTMLDivElement>()` + new type-level assertion.
- e2e `"dragging the sheet body down…"` comment/label updated (drag origin already at `box.y+16`, on the handle — minimal churn).
