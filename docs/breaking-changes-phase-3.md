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

# Phase 3 breaking changes — Wave 2: Alert · ContextMenu · Sheet · ActionSheet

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

## ActionSheet

Charter: `docs/api-conventions.md`; audit: `docs/audit-2026-07-unified.md`. v0, no back-compat shims. Kinds: **type** (compile-time only), **behavior** (same name, changed runtime contract), **additive** (new optional surface), **doc/contract** (declared truth, no shape change).

| # | Prop / shape | Before | After | Kind | Consumer migration |
|---|---|---|---|---|---|
| 1 | `ActionSheetAction.id` | absent; rows keyed internally by `` `${role}:${label}` `` | **`id: string` required** on every action; React key + roving/active-item reconciliation derive from `id` (charter §8 rule 2 + §16.6 collection identity; fixes audit §6.5) | source-breaking | Add a stable, unique `id` to every `ActionSheetAction`. Two actions may now share a `label` without colliding, and roving focus follows the action's identity across reorder/removal (never a stale index). |
| 2 | Collection keying (behavior) | duplicate `role+label` collide (key clash / last wins) | duplicate labels supported; identity is `id`, label-independent; a duplicate `id` is a dev-mode `console.error` (first occurrence wins in production, via `shared/collection`) | behavior (dev warning) | None beyond #1; previously-broken duplicate-label sheets now render both rows. Give every action a unique `id`. |
| 3 | `cancel` role weight | rendered `weight="regular"` like every other row (audit §7 item 4: cancel never bold) | `role="cancel"` renders **`weight="bold"`** — Apple's emphasised/separated Cancel; `default`/`destructive` stay `regular` (emphasis is weight, not colour-only) | behavior (visual) | None (source-compatible). Cancel rows now render bold; visual baselines regenerate. |
| 4 | `ref` | `ref?: Ref<HTMLElement>` (inherited `PresentationalProps` default), cast internally via `ref as Ref<HTMLDivElement>` | `ref?: Ref<HTMLDivElement>` — `ActionSheetProps extends PresentationalProps<HTMLDivElement>` (charter §4; target = the `role="menu"` glass `<div>`); the internal cast is gone | type-breaking | Retype any `useRef<HTMLElement>()`/`RefObject<HTMLElement>` bound to ActionSheet to `HTMLDivElement`. Runtime target unchanged (the portalled menu panel; `null` while closed). |
| 5 | `tint` | inherited-and-ignored on the base (P0.B6) | not on the surface — `tint=` is a **type error** (base already tint-free; rows take the role palette) | type-reject (P0.B6 lock) | Recolor via action `role` (`destructive`), not `tint`. |
| 6 | `labelProps` | absent | **add** `labelProps?: LabelProps` (shared `Pick<TextProps,…>` from `shared/text-label`), spread last into the header `title` `Text` via `TextLabel` (charter §2, ADR-0028) | additive | Optional. |
| 7 | `messageProps` | absent | **add** `messageProps?: LabelProps`, spread last into the header `message` `Text` via `TextLabel` (charter §2) | additive | Optional. |
| 8 | Focus-loss dismissal (behavior) | focus leaving the open menu (Tab-out / programmatic blur to an outside node) left the sheet open — APG menu-pattern violation, previously untested | a fourth dismissal path: focus-out to a node outside the panel closes it and restores focus to the trigger (opt-in `Popup` `closeOnFocusOut`); an incidental blur (`relatedTarget === null`) and inter-row focus moves are ignored; a controlled consumer still owns the mount and only receives `onOpenChange(false)` | behavior | Consumers that relied on the menu surviving a Tab-out will now see it dismiss. Keyboard focus management matches the APG menu pattern. |
| 9 | Empty/blank header text (behavior) | an empty-string `title`/`message` rendered a stray empty `Text` node | routed through the shared `TextLabel` guard (ADR-0028): an empty/absent string elides the element entirely | behavior (bugfix) | None; blank headers no longer emit empty nodes. |
| 10 | Open-state machine | hand-rolled `isControlled`/`useState`/`useCallback` triad | shared `useControllableState` machine (§6.1): dev-warns on a controlled↔uncontrolled `open` mode switch and drops same-value no-op notifications | behavior (dev warning) | Decide `open` vs `defaultOpen` at mount and keep it for the component's lifetime. |
| 11 | `children` role (contract) | undocumented | declared `children role: none` — structured content is the `actions` prop only (charter §8, §16.6) | doc/contract | None. |

Exports unchanged: `ActionSheet`, `ActionSheetProps`, `ActionSheetAction`, `ActionSheetActionRole`, `ActionSheetPlacement`. Deferred (documented in the ContextMenu spec `## Out of scope`): adoption of the shared `shared/menu-row` primitive for the action rows — ActionSheet keeps its hand-rolled Shape-R rows (native `<button role="menuitem">` + `aria-disabled`/`data-disabled` + click guard) for this wave.

---

# Phase 3 breaking changes — Wave 3: Picker · SegmentedControl · DisclosureGroup

Wave-3 of the Phase 3 component migration (charter: `docs/api-conventions.md`;
audit: `docs/audit-2026-07-unified.md`). These are **breaking** public-API
changes; the library is v0 with no back-compat shims (charter Scope).

## Picker — Phase 3 breaking-change table (v0, no compat aliases)

No public **prop is renamed** (see name audit in specChanges — every name already conforms to the charter + SwiftUI mapping). All breaks below are type-level or behavioral.

| # | Surface | Before | After | Kind | Who breaks / migration |
| --- | --- | --- | --- | --- | --- |
| 1 | `ref` type | `Ref<HTMLElement>` (inherited `ControlProps` default) | `Ref<HTMLDivElement>` (`PickerProps extends ControlProps<HTMLDivElement>`, charter §4) | type-level | Consumers who annotated `RefObject<HTMLElement>`/`createRef<HTMLElement>()` must narrow to `HTMLDivElement`. Existing test `picker.test.tsx:526` (`createRef<HTMLElement>()`) is now obsolete → deleted + replaced with a `createRef<HTMLDivElement>()` test. |
| 2 | `menu` trigger label when controlled `value` ∉ `items` | echoes the raw `value` string (`… ?? selectedValue`, picker.tsx:465) | renders the defined empty/placeholder label — no raw key echo (matches segmented "no checked radio" / wheel "no activedescendant") | behavioral | Anyone relying on the raw-key echo (a data-loss bug); the new single fallback is documented in spec §Interaction. |
| 3 | `disabled` + `defaultOpen`/`open={true}` | panel could seed/stay open while disabled (no guard at picker.tsx:403–409) | `disabled` hard-suppresses open — panel stays closed, `onOpenChange` never fires | behavioral | Consumers pre-opening a disabled menu; charter §3 "disabling emits nothing / suppresses all interaction". |
| 4 | Duplicate item `value` | silent; undefined dupe behavior | dev-time `console.error` warning; production first-match wins (locked) | dev + behavioral | Collections with colliding `value`s (§16.6 identity contract). Duplicate **labels** remain valid. |
| 5 | `menu` trigger `ArrowDown` | no-op (no handler) | opens the panel and seeds the active option (selection, else first-enabled) | behavioral (additive) | Spec §Interaction / APG listbox-button contract; a consumer relying on ArrowDown being inert (unlikely). |
| 6 | value-triad mode switch | silent | dev-warns on controlled↔uncontrolled switch (via shared `useControllableState`) | dev behavioral | Consumers who toggled `value` between `undefined` and a string after mount; charter/§8 mode-switch is unsupported. |

Spec-only truth fixes (not consumer-observable, but break `spec_lock`/`spec_impl_drift` until re-signed): §Anatomy `Popover`/`overlay.tsx`→`Popup`/`popup.tsx`; segmented `<div role="radio">`→native `<input type="radio">`; "five pickerStyle variants"→"three"; root `data-size` claim reconciled; tri-platform header reconciled to the ADR-0014 iOS baseline. `spec.lock` re-signed after edits.

---

## SegmentedControl — Phase 3 breaking-change table

Charter: `docs/api-conventions.md`; audit: `docs/audit-2026-07-unified.md`. v0, no back-compat shims. Kinds: **type** (compile-time only), **behavior** (same name, changed runtime contract), **doc/contract** (declared truth, no shape change). **No prop or attribute renames** — every SegmentedControl name (`distribution`/`data-distribution`, `onChange`, `labelProps`, `disabled`, `size`, `value`/`defaultValue`) already conforms to the charter; SegmentedControl is the *canonical source* the other components rename toward (§5 distribution, §7 full 5-step scale).

| # | Prop / shape | Before | After | Kind | Consumer migration |
|---|---|---|---|---|---|
| 1 | `ref` | `ref?: Ref<HTMLElement>` (inherited `SizedControlProps` default `E = HTMLElement`) | `ref?: Ref<HTMLDivElement>` — `SegmentedControlProps extends SizedControlProps<HTMLDivElement>` (charter §4 rule 1; target = `role="radiogroup"` div) | type | Retype any `useRef<HTMLElement>()` / `RefObject<HTMLElement>` bound to SegmentedControl to `HTMLDivElement`. Runtime target unchanged (already the radiogroup root). |
| 2 | Missing controlled `value` (behavior) | a `value` matching no `.Item` silently falls back to visual index 0 — the first segment renders `aria-checked="true"` (local `indexOf` clamps the `-1` not-found sentinel to `0`) | resolves to **no selection**: every segment `aria-checked="false"`, the indicator pill rests hidden at index 0 without claiming a segment, roving `tabIndex={0}` moves to the first enabled segment for keyboard entry (via `shared/collection` `resolveActiveId`, §8 collection contract: "a missing controlled value never silently displays another selection") | behavior | A bogus/stale controlled `value` no longer shows a wrong selection. Pass a `value` that matches an `.Item`, or accept an unselected control. Same rule applies to an explicit `defaultValue` that matches nothing (uncontrolled). |
| 3 | Duplicate `.Item` `value` | accepted silently; duplicate `value`s produce colliding React keys / an ambiguous selection | dev-mode `console.error` naming the duplicate value(s); production keeps the first occurrence and drops the rest (via `shared/collection` `resolveCollection`, §16.6 + §8) | behavior (dev warning) | Give every `.Item` a unique `value`. Duplicate visible **labels** remain fully supported (identity is `value`, never the label). |
| 4 | Non-`.Item` children | fragments, wrapper components, and stray nodes are silently filtered out (`type === SegmentedControl.Item` filter drops them) | dev-mode `console.error` when `children` contains any non-`.Item` node (fragments/wrappers/text); production still filters so a shipped app degrades rather than crashes (charter §8 `items` role: "arbitrary children are a dev-mode error") | behavior (dev warning) | Pass only `SegmentedControl.Item` children directly (no Fragment/`.map` wrapper element around them; a bare array from `.map` is fine). |
| 5 | `onChange` firing (behavior) | fires when the local `select()` sees `next.value !== resolved` | fires **exactly once per accepted request** through `useControllableState` (§6.1 shared triad; §8 callback contract): no-op re-selection, disabled interaction, and a parent-driven controlled change all emit nothing | behavior | Consumers counting emissions per gesture may see fewer/none for no-op taps. Parent-driven `value` changes never re-enter `onChange`. |
| 6 | Controlled↔uncontrolled mode switch | undetected; switching between `value` and `defaultValue` after mount silently mis-behaves | dev-mode `console.error` (via `useControllableState` mode guard, §8) | behavior (dev warning) | Decide the mode at mount and keep it for the component's lifetime. |
| 7 | `SegmentedControlSize` | `export type SegmentedControlSize = Size` (bare alias of the shared union) | `export type SegmentedControlSize = Extract<Size, "mini" \| "small" \| "regular" \| "large" \| "xlarge">` — an explicit own `Extract` (charter §7 rules 3–4: no cross-aliasing; sizable-ness readable from the type graph) | type (resolved type identical) | None — the resolved union is byte-identical (all five members). Cosmetic type-source change so the scale can evolve without aliasing bare `Size`. |
| 8 | `asChild` (doc drift) | component + props TSDoc claim `asChild` is "inherited from the base but unused" | claim removed — `SizedControlProps` does **not** carry `asChild` (it lives on the opt-in `SlottableProps` mixin), so the surface already type-rejects `asChild`; TSDoc made truthful | doc/contract | None. `asChild=` was already a type error; docs now say so. |
| 9 | `tint` (doc drift) | spec Out-of-scope claims `SegmentedControlProps extends Omit<SizedControlProps, "tint">` | claim corrected to `extends SizedControlProps` — the sized base is tint-free by construction (no `Omit`); `tint=` remains a type error and no `data-tint` is written (charter §2/§6; P0.B6 lock) | doc/contract | None. |
| 10 | `children` role (contract) | undocumented | declared `children role: items` in `.Item`-parent TSDoc + spec anatomy; `.Item` children role: `label` (charter §8) | doc/contract | None. |
| 11 | SwiftUI→React prop map | absent from `spec.md` | added `### SwiftUI → React prop map` under Variants (charter §6 rule 3; audit §11) | doc/contract | None. |

Exports unchanged: `SegmentedControl`, `SegmentedControlProps`, `SegmentedControlItemProps`, `SegmentedControlSize`. No new exported members (contrast ContextMenu/Alert, which added `id`).

---

## DisclosureGroup — Phase 3 breaking-change table (v0, no compat aliases)

| # | Change | Before | After | Kind | Consumer impact & remediation |
|---|--------|--------|-------|------|------------------------------|
| 1 | **Remove public `onClick`** (charter §1) | `onClick?: (event: MouseEvent<HTMLButtonElement>) => void` — fired on every header activation before state resolved | prop deleted from `DisclosureGroupProps`; header's internal `onClick` wiring is now an implementation detail | Runtime + type break | Consumers using `onClick` for analytics/haptics/side-effects migrate to `onExpandedChange(next)` (fires on every toggle, both modes). No `onPress` replacement — DisclosureGroup is a value/presentation control, not a command control (§1 rule 4). Passing `onClick` becomes a TS error and is silently ignored at runtime. |
| 2 | **Narrow `ref` type** (charter §4) | `ref?: Ref<HTMLElement>` (inherited, bare) | `ref?: Ref<HTMLDivElement>` (semantic root `.lq-disclosure-group` div) | Type break (runtime target unchanged) | Source-compatible for consumers who annotated `useRef<HTMLDivElement>()` or read from a callback ref; breaks consumers who bound `RefObject<HTMLElement>` and now pass a wider ref — retype to `HTMLDivElement`. |
| 3 | **Add `labelProps`** (charter §2, fixes DatePicker §7 spec phantom) | no per-instance label typography seam; restyling required passing a whole `<Text>` node as `label` | `labelProps?: LabelProps` (shared `Pick<TextProps, "variant"\|"weight"\|"color"\|"tint"\|"tracking"\|"transform"\|"italic"\|"lineHeight"\|"wrap">` from `shared/text-label`), spread last into the header's primary `TextLabel` | Additive (non-breaking) | New optional prop; existing call sites unaffected. Makes DatePicker's spec'd `labelProps` pass-through to DisclosureGroup truthful. |
| 4 | **Delete obsolete `onClick` unit tests, add replacement failing test** (charter test policy) | `describe("DisclosureGroup — onClick")` — 3 tests asserting onClick fires on pointer/Enter and is suppressed while disabled | those 3 tests deleted (convention invalidated them); new failing test asserts DisclosureGroup exposes no public click-level prop and a stray `onClick` is not wired to a consumer handler | Test-surface break (in-policy) | Recorded here per charter: an obsolete test is deleted beside a new failing test, never edited to fit the implementation. |
| 5 | **Header `:focus-visible` ring added** (audit §6.10/§7, WCAG 2.2 SC 2.4.13) | `.lq-disclosure-group-header` had no keyboard focus indicator | header joins the shared LIBRARY FOCUS RING selector list | Additive visual change | New keyboard-focus outline appears; e2e visual baselines for the header regenerate. |

---

# Phase 3 breaking changes — Wave 4: Slider · Stepper · DatePicker

Wave-4 of the Phase 3 component migration (charter: `docs/api-conventions.md`;
audit: `docs/audit-2026-07-unified.md`). These are **breaking** public-API
changes; the library is v0 with no back-compat shims (charter Scope).

## Slider — Phase 3 breaking-change table (v0, no compatibility aliases)

No public prop is **renamed** — every Slider prop already maps faithfully to its SwiftUI initializer parameter under idiomatic-React spelling (`value`/`defaultValue`←`value:`, `min`/`max`←`in:`, `step`←`step:`, `onEditingChanged`←`onEditingChanged:`, `minLabel`/`maxLabel`←`minimumValueLabel:`/`maximumValueLabel:`), and the charter's applicability rows for Slider read "conforms / keep" on §1 (value control, no `onPress`), §2 (`labelProps` — has/keep), §5 (no distribution axis), §6 (variant maps to init forms), §7 (non-sizable), §8 (no children). The breaking changes are all **type-narrowing + behavioral hardening**, per charter §3/§4 and the audit §6.10/§7 Slider rows.

| # | Change | Before | After | Impact / migration |
|---|--------|--------|-------|--------------------|
| B1 | **Ref type narrowed** (charter §4 rules 1–2, 4) | `SliderProps extends TintableControlProps` → `ref?: Ref<HTMLElement>` (widened) | `SliderProps extends TintableControlProps<HTMLDivElement>` → `ref?: Ref<HTMLDivElement>` | Type-level break: consumers who annotated `RefObject<HTMLElement>` must narrow to `HTMLDivElement`. Source-compatible for anyone who inferred or wrote `HTMLDivElement`. Ref still targets the `role="slider"` root. |
| B2 | **Keyboard commit dedup unified** (audit §6.10 high / §7 P2, finding 1) | `commitFromKey` calls `setSliderValue` directly, bypassing the `lastEmitted` ref that pointer `commit` uses | keyboard commit shares the same `lastEmitted` cross-mode dedup as pointer commit | Behavioral break for consumers relying on repeat `onChange` fires: a **controlled** slider whose parent defers/rejects, held ArrowRight, now fires `onChange` **once per distinct value** instead of every key-repeat tick. (Buggy behavior removed.) |
| B3 | **Disabled suppresses pointer-move** (charter §3 Shape-W "every handler", finding 2) | `onPointerMove` processes moves without a `disabled` re-check | `onPointerMove` early-returns when `disabled` | Behavioral: a slider disabled mid-gesture no longer commits stray moves. |
| B4 | **Blur-on-disable** (charter §3 migration note, "Shape W every-handler") | disabling a focused slider leaves it focused | disabling blurs the root (loses focus alongside `tabIndex={-1}`) | Behavioral: focus leaves the control when it becomes disabled. |
| B5 | **RTL pointer mapping** (audit §7 P2, finding 3) | `valueAt` hard-codes `(clientX − rect.left)/rect.width` (LTR only) | maps against the effective document direction; under `dir="rtl"` the axis mirrors (left edge → max) | Behavioral break for RTL consumers: drags now map forward instead of backward. (Buggy behavior removed.) |
| B6 | **Continuous values quantised to finite precision** (audit §7 P2, finding 6) | continuous (`step=0`) values reach `onChange`/`aria-valuenow` with float noise (e.g. `0.30000000000000004`) | continuous commits are rounded to a bounded precision derived from the range | Behavioral: `onChange` and `aria-valuenow` emit clean numbers; consumers doing exact `===` on raw float output may observe rounded values. |
| B7 | **`onEditingChanged(false)` on unmount mid-drag** (audit §7 P2, finding 5) | unmounting during a press emits `true` and never `false` | teardown emits `onEditingChanged(false)` if a gesture was in flight at unmount | New callback emission at unmount; consumers gain a guaranteed editing-end signal (matches SwiftUI's balanced begin/end). |
| B8 | **Bound-update re-clamp semantics defined** (audit §7 P2, finding 7) | shrinking `max` re-quantises on read only; expanding bounds back **resurrects** the stale internal value | shrinking bounds commits the clamp, so a later expand does not resurrect the old value | Behavioral: `value`/`aria-valuenow` stays at the clamped value after bounds change; documented in spec §Interaction. |
| B9 | **Vacuous keyboard-glide test replaced** (audit §9 A-addition, finding 4) | `slider.test.tsx:712–726` executes the deflate path with zero `expect` calls | deleted; replaced by an asserting test on the same code path | Test-suite change only — recorded here per charter "obsolete test deleted beside a new failing one." |

---

## Stepper — Phase 3 breaking-change table (v0, no compat aliases)

| # | Change | Before | After | Kind | Consumer migration |
|---|--------|--------|-------|------|--------------------|
| 1 | `variant` prop removed | `<Stepper variant="callback" onIncrement=… onDecrement=… />` / `variant="value"` | Mode inferred: supply `onIncrement`/`onDecrement` (no value binding) for callback mode; omit them for value mode | API (breaking) | Delete `variant`; callback callers already pass `onIncrement`/`onDecrement`, so just drop the prop. No compat alias (v0). |
| 2 | `StepperVariant` type export removed | `import { StepperVariant } from "@liquidify/react"` | — | API (breaking) | Remove the import; the type has no referent. |
| 3 | `StepperProps` is now a discriminated union | flat interface allowing value props **and** `onIncrement`/`onDecrement` together | `StepperValueProps \| StepperCallbackProps` — opposite-arm props typed `never` | Type (breaking) | A props object that mixed a value binding with `onIncrement`/`onDecrement` is now a type error; split into one mode. |
| 4 | `ref` narrowed | `Ref<HTMLElement>` | `Ref<HTMLDivElement>` | Type (breaking, source-compatible if correctly annotated) | Retype `RefObject<HTMLElement>` → `RefObject<HTMLDivElement>`. Runtime target unchanged (spinbutton root div). |
| 5 | Negative `step` no longer reverses direction | `step={-5}` decremented on `+` press | `step={-5}` coerced to `1` (positive) | Behaviour (breaking) | Use a positive `step`; put direction in the button pressed, not the sign. |
| 6 | Home/End use coerced-finite bounds | `min={NaN}` + Home set `aria-valuenow="-Infinity"` permanently; Home/End fired on unbounded axes reading raw prop | Home/End resolve against `lo`/`hi` (coerced) and no-op when that bound is unbounded (undefined/non-finite) | Behaviour (bug-fix, breaking) | None for finite bounds; non-finite/undefined-bound callers relying on the old jump lose it (was invalid). |
| 7 | NaN controlled `value` respects the no-op guard | every press emitted `onChange` (NaN defeated the equality guard) | `value={NaN}` coerced to a finite in-bounds value; a press at the coerced bound emits nothing | Behaviour (bug-fix, breaking) | Pass a finite `value`; a genuine at-bound no-op now correctly stays silent. |
| 8 | `aria-labelledby`-only segment names fixed | segments read `", Decrement"` / `", Increment"` (malformed leading comma) | segments reference the labelled element + the `Decrement`/`Increment` suffix — no leading comma, label included | Behaviour/a11y (bug-fix, breaking) | AT users relying on the (broken) comma-only name see the corrected name; assertions on `", Decrement"` must update. |
| 9 | Obsolete tests replaced | tests passing `variant="callback"` | callback mode asserted via `onIncrement`/`onDecrement` presence only | Test (breaking) | Charter: delete the obsolete `variant`-based tests beside the new failing ones (recorded in test plan). |

Spec-only truth fix (not consumer-observable, but broke `spec_impl_drift` until
reconciled): §Tokens named a phantom `--lq-stepper-disabled-opacity` custom
property (never declared in source or `styles.css`); the real mechanism is
`opacity: var(--lq-opacity-muted)` on `.lq-stepper-capsule` under
`.lq-stepper[data-disabled]`. `spec.lock` re-signed after edits.

Exports: `StepperProps` replaced by `StepperValueProps` + `StepperCallbackProps`
(both newly exported; `StepperProps` remains exported as their union).
`StepperVariant` removed — no replacement.

---

## DatePicker — Phase 3 breaking-change table (v0, no compat aliases)

Charter: `docs/api-conventions.md`; audit: `docs/audit-2026-07-unified.md` §6.10/§7. v0, no back-compat shims. Kinds: **type** (compile-time only), **behavior** (same name, changed runtime contract), **additive** (new surface, existing callers unaffected).

| # | Change | Old contract | New contract | Kind | Severity | Migration |
|---|--------|--------------|--------------|------|----------|-----------|
| 1 | `ref` type narrowed | `ref?: Ref<HTMLElement>` (inherited un-narrowed); `useForwardedRef<HTMLElement>` | `DatePickerProps extends ControlProps<HTMLDivElement>`; `ref?: Ref<HTMLDivElement>`; `useForwardedRef<HTMLDivElement>` | type (runtime target identical) | Low | Consumers who typed `RefObject<HTMLElement>` narrow to `HTMLDivElement`; correctly-annotated consumers unaffected. |
| 2 | Same-month controlled `value` sync | the value-sync effect moved the roving-tabindex stop ONLY on a month-boundary crossing; a same-month `value` A→B left `tabindex="0"` on the stale day (APG grid violation) | the effect re-resolves the roving stop on ANY controlled `value` change, same-month or cross-month; `tabindex="0"` always lands on the current `value`'s day when visible | behavior (bugfix) | High | None for correct consumers; consumers depending on the stale-stop bug break (intended). |
| 3 | Invalid `Date` handling | any `Date` accepted, incl. `new Date("x")` → NaN arithmetic silently corrupts the grid | an invalid `Date` in `value`/`defaultValue`/`min`/`max` is rejected: falls back to the deterministic default and warns in dev (`console.error`) | behavior | Medium | Pass a valid `Date`; malformed input no longer renders a broken grid. |
| 4 | Default determinism / SSR | `new Date()` resolved at mount AND `const today = new Date()` recomputed every render → SSR/CSR hydration divergence | "today" resolved once (stable mount value); supply `defaultValue` for a deterministic server render | behavior (SSR) | Medium | For deterministic SSR, supply `defaultValue`; the uncontrolled client-only default is unchanged visually post-mount. |
| 5 | Bounded range | no `min`/`max`; every in-month day active; year wheel hardcoded 1900–2100 | new `min?: Date` / `max?: Date`; days outside `[min,max]` are `aria-disabled`+`data-disabled`, non-selectable, excluded from roving; the year wheel's range derives from `[min,max]` (default 1900–2100) | additive + behavioral when set | Medium | Omitting both preserves prior behavior; setting them disables out-of-range days. |
| 6 | Localization | English names + Sunday-first hardcoded | new `locale?: string` (Intl names/numerals), `firstDayOfWeek?: 0..6`, `calendar?: string`; defaults reproduce `en-US`/Sunday-first byte-for-byte | additive | Low | Omitting all three reproduces current output; non-breaking for existing callers. |
| 7 | `labelProps` seam | no `labelProps`; spec falsely documented one threaded to DisclosureGroup | `labelProps?: LabelProps` (shared `Pick<TextProps, …>`) threaded into the header `DisclosureGroup`'s existing `labelProps` | additive | Low | New optional prop; spec becomes truthful. |

---

## ShareLink — Phase 3 breaking-change table

No prop is *renamed* — every SwiftUI-faithful name already lands (`item` / `subject` / `message` = `ShareLink(item:subject:message:)`, `variant` = `.buttonStyle`, `size` = `.controlSize`, `tint` = `.tint`, `onShare` = completion). The charter demands three shape changes: one type narrowing (breaking) and two additive activation props.

| Change | Old surface | New surface | Kind | Charter | Consumer impact |
|---|---|---|---|---|---|
| `ref` type narrowed | `ref?: Ref<HTMLElement>` (inherited from `SizedControlProps`/`TintableControlProps` defaulted to `HTMLElement`); impl carried `forwardedRef as Ref<HTMLButtonElement>` widening cast | `ref?: Ref<HTMLButtonElement>` via `extends SizedControlProps<HTMLButtonElement>, TintableControlProps<HTMLButtonElement>`; widening cast deleted | **Breaking (type-level only)** | §4 rule 1–2, table row `ShareLink → Ref<HTMLButtonElement> / native <button>` | Source-compatible for consumers who annotated `Ref<HTMLButtonElement>` or used `createRef<HTMLButtonElement>()`; **breaks** anyone who bound `RefObject<HTMLElement>`. Runtime target unchanged (always the composed Link's action-mode `<button>`). |
| add `onPress` | none — activation was only observable via `onShare` (completion) | `onPress?: () => void` — payload-free semantic activation, fires at invocation, at most once per interaction | Additive | §1 rule 1, table row `ShareLink → add (fires at invocation; onShare stays completion)` | New capability; no existing call breaks. |
| add `onClick` escape hatch | none (internal `onClick={handleShare}` was library-private) | `onClick?: (event: MouseEvent<HTMLButtonElement>) => void` — "Low-level native passthrough; prefer `onPress`." Fires FIRST; `event.preventDefault()` suppresses `onPress` **and** the share invocation | Additive | §1 rule 2–3, table row `ShareLink → keep (documented escape hatch)` | New capability; no existing call breaks. |
| `children` role declared | undeclared | TSDoc gains standard sentence `children role: label` (token parity via Button, no `labelProps`) | Non-breaking (doc/contract) | §8 row `ShareLink → label`; §2 row `ShareLink → n/a token parity via Button` | Contract now explicit; changing it later is breaking. |
| `size` / sizable signal | `extends SizedControlProps`, `size?: ButtonSize` | unchanged — kept as truthful `ButtonSize` re-export; sizable readable from the type graph | Non-breaking (locked) | §7 rule 3–4 (composition-wrapper exception) | none. |

**Not changed (conforms, locked):** `variant: ButtonVariant`, `disabled` (Shape N — native `<button disabled>`, no `aria-disabled`), `className`, `aria-label`, `onShare` (completion callback — charter §1 explicitly *unchanged*), `onError`, exported types `ButtonSize`/`ButtonVariant`/`LiquidColor`. No `distribution` axis (§5 n/a), no `labelProps` seam (§2 token parity).

Value triad now flows through the shared `useControllableState` machine (§6.1): a controlled↔uncontrolled mode switch dev-warns; a parent re-render with an equal `value` emits no `onChange`. Exports unchanged. `spec.lock` re-signed after the spec truth-up.

---

## Icon — Phase 3 breaking-change table (v0, no compat aliases)

Charter: `docs/api-conventions.md`; audit: `docs/audit-2026-07-unified.md` §7 Icon row (line 259). Icon is a root-level exported primitive (`src/icon.tsx`), not a catalogued `components/<name>/` component — no `spec.md`/`spec.lock`; its contract lives in TSDoc. Kinds: **type** (compile-time only), **behavioral** (same name, changed runtime contract, surfaced at compile time here).

| # | Change | Before | After | Breaking? | Who breaks / migration |
| --- | --- | --- | --- | --- | --- |
| 1 | `name` type narrowed to strict `IconName` | `name: IconName \| (string & {})` — any string compiled; unknown → placeholder | `name: IconName` (registered arm); arbitrary strings are a compile error | Yes (type) | Consumers passing a non-registered string literal/dynamic `string` to `name`. Migration: use a registered `IconName`, or move to the new `glyph` custom path. Internal callers (Slider `bounds` `minIcon`/`maxIcon` use `volume`/`volume-high`) unaffected. Runtime keeps a defensive `?? PLACEHOLDER_GLYPH` for untyped JS callers, so no runtime crash — only the type advertises less. |
| 2 | `IconProps` becomes a discriminated union | flat interface, `name` always required, no `glyph` | union: `{name: IconName; glyph?: never}` \| `{name?: string; glyph: ReactNode}`, with the `Icon` component's own call signature additionally keyed off the literal `name` value so the two arms are truly mutually exclusive | Yes (type) | Consumers that typed a value as `IconProps` and mutated `name`/spread conditionally may need to pick an arm. Common `<Icon name="volume" />` usage is source-compatible. |
| 3 | Silent placeholder-for-unknown-name behaviour removed from the public contract | `<Icon name="anything" />` → rounded-square placeholder, no diagnostic | unknown name is a compile error; explicit `glyph` renders custom content | Yes (behavioural, compile-time surfaced) | Anyone relying on the placeholder as a runtime fallback for dynamic names. Migration: supply `glyph` for custom glyphs. `link.stories.tsx`/`link.test.tsx`'s `<Icon name="safari" />` (an unregistered, Apple-trademarked glyph that was never a good registry candidate) moved to the `glyph` path. |
| 4 | `ICON_NAMES` added to root barrel | not exported from `src/index.ts` | `export { ICON_NAMES }` | No (additive) | none |
| 5 | `glyph?: ReactNode` custom-glyph prop added | none | present on the custom arm | No (additive) | none |

Exports: `IconName`/`IconProps`/`Icon` unchanged as export names; `IconProps`'s shape changes per row 2. `ICON_NAMES` newly re-exported (row 4).

---

## Gauge — Phase 3 breaking / behavior changes

No public prop is **renamed**: every current name (`value`, `min`, `max`, `label`, `currentValueLabel`, `minimumValueLabel`, `maximumValueLabel`, `variant`, `tint`, `className`, `ref`, `aria-label`) is already the SwiftUI-faithful, charter-conforming spelling (charter §2/§4/§6/§7/§8 mark Gauge "add"/"narrow"/"conforms" — never "rename"). The breaks below are type-surface and behavioral.

| # | Change | Before | After | Kind | Impact |
|---|--------|--------|-------|------|--------|
| 1 | Ref narrowed to concrete element (charter §4) | `GaugeProps extends TintableControlProps` → `ref?: Ref<HTMLElement>` | `GaugeProps extends TintableControlProps<HTMLDivElement>` → `ref?: Ref<HTMLDivElement>` (targets the `role="meter"` root `<div>`, unchanged runtime target) | Type breaking | Consumers who bound `RefObject<HTMLElement>`/`createRef<HTMLElement>()` must retype to `HTMLDivElement`. Source-compatible for correctly-annotated consumers. Existing `createRef<HTMLElement>()` ref test is invalidated → deleted + replaced (charter migration protocol). |
| 2 | Inverted bounds normalized before ARIA + geometry (audit §7 B-finding) | `min > max` yields `span < 0`: `aria-valuemin > aria-valuemax` (invalid ARIA) and a poisoned `--lq-gauge-fraction` | `lo = min(min,max)`, `hi = max(min,max)`; ARIA triad + fraction computed from the sorted pair; value clamped into `[lo,hi]` | Behavior breaking | Any consumer relying on the prior broken min>max render changes output. Correct/ordered-bounds callers unaffected. |
| 3 | `labelProps?: LabelProps` seam added (charter §2, ADR-0028) | absent (spec listed it **out of scope**) | additive prop; the shared `LabelProps` `Pick` spread **last** into the primary `label` Text (linearCapacity + accessoryCircularCapacity ring label) | Additive | none for existing callers; retires the "out of scope" spec claim. |
| 4 | `valueProps?: LabelProps` secondary seam added (charter §2 rule 3) | absent | additive prop; spread **last** into the `currentValueLabel` Text (accessoryLinear `.lq-gauge-current` + accessoryCircular `.lq-gauge-arc-current`) | Additive | none for existing callers. |
| 5 | Ring/arc sweep spec-drift reconciled to shipped geometry (audit §7 A-medium ×2 CONFIRMED) | spec Anatomy/Tokens say ring ≈300° (gapped) / arc ≈270°; CSS ships ring `360deg` (full donut) / arc `230deg`; CSS comments cite stale 270°/225°/135° math | spec documents shipped geometry (full-donut ring, no gap; ~230° arc); CSS comments corrected to 230°; **CSS geometry unchanged** so visual baselines stay green | Doc/comment | none — public API and render unchanged; the fidelity oracle (committed baseline) is authoritative over the pre-implementation spec estimate. |

---

## ProgressIndicator — Phase 3 breaking changes

**Prop renames: none.** Every public prop already conforms to its charter section and SwiftUI mapping, so no rename is in-policy (charter says rename ONLY where required):
- `variant` (`circular | linear`) = §6 presentation-style axis, `ProgressViewStyle` — conforms.
- `value` = SwiftUI `ProgressView(value:)` — conforms.
- `tint` = §6/ADR-0024 color axis — conforms.
- `size` (`ProgressIndicatorSize`) = §7 sizable subset — conforms.
- `children` = §8 role `label` — conforms.
- `labelProps` = §2 canonical seam name — conforms.

Two breaking changes ship (both in-policy for v0, no compat aliases):

| # | Change | Kind | Before | After | Consumer migration |
| --- | --- | --- | --- | --- | --- |
| 1 | `ProgressIndicatorProps extends SizedControlProps` → `extends SizedControlProps<HTMLDivElement>` (charter §4; ref narrows to the semantic-root `<div role="progressbar">`) | Type-level | `ref?: Ref<HTMLElement>` | `ref?: Ref<HTMLDivElement>` | Annotate handles as `HTMLDivElement` (`useRef<HTMLDivElement>(null)` / `createRef<HTMLDivElement>()`). Source-compatible for correctly-annotated consumers; breaks bindings typed `RefObject<HTMLElement>` (`RefObject.current` is invariant → not assignable). **Recorded test migration:** the existing object-ref test `progress-indicator.test.tsx:320-324` (`createRef<HTMLElement>()`) becomes a `tsc --noEmit` error under `include:["src"]` and is deleted as obsolete; a new failing test using `createRef<HTMLDivElement>()` is added beside it (charter "new failing test beside a deleted obsolete one"). The callback-ref test at 326-337 is untouched — its `(n) => …` param is contextually re-typed to `HTMLDivElement | null`, still compiles, still passes. |
| 2 | `variant="circular"` is now **always indeterminate** — determinacy is scoped to `variant="linear"` (audit §7 P2 CONFIRMED; charter §6 "the style axis can't lie to AT") | Behavioral + ARIA | `variant="circular" value={0.5}` → `data-state="determinate"`, `aria-valuenow="50"`, `aria-valuemin="0"`, `aria-valuemax="100"`, but a perpetually spinning visual (ARIA↔visual disagree) | Same input → `data-state="indeterminate"`, **no** `aria-valuenow`/`aria-valuemin`/`aria-valuemax`; spinner renders; ARIA now agrees with the visual | For a determinate readout use `variant="linear"` (or omit `variant` so a numeric `value` auto-resolves to linear). No existing test is invalidated (the only circular+value test, 163-166, asserts `data-variant` alone and stays green); new assertive tests are added. A filled-arc determinate ring stays out of scope (no new render path invented — the judge-rejected over-reach is deliberately not taken). |

Non-breaking fixes shipped in the same pass (recorded here for completeness, no API/behavior change): spec `§Tokens` spoke-color token corrected to match shipped CSS (no pixel change); spec `§Anatomy`/`§Accessibility` reconciled to the shipped `<div role="progressbar">`; internal 12-spoke SVG array hoisted to a module const.

---

## GroupBox — Phase 3 breaking changes

No public prop is **renamed**: `label` and `children` are already the
SwiftUI-faithful spelling (`GroupBox(_:content:)`/`GroupBox(content:label:)`
title view = `label`; content closure = `children`). One behavioral bugfix,
one type-level ref narrowing, and two additive/contract-clarification changes
ship (all in-policy for v0, no compat aliases).

| Old surface | New surface | Kind | Consumer impact |
| --- | --- | --- | --- |
| `label={false}` (and `null`) rendered an empty `<div class="lq-group-box-label">` and set `aria-labelledby` at that empty element | `label={false}`/`null`/`true`/`""` render **no** label region and set **no** `aria-labelledby` (treated as label-less, matching an omitted `label`) | Behavioral break (bugfix, audit §7 CONFIRMED) | Any consumer relying on a rendered-but-empty label region or a dangling `aria-labelledby` disappears. Accessible name for these boxes is now correctly absent (unnamed group). Low real-world blast radius; corrects a spec violation. |
| `ref?: Ref<HTMLElement>` (via `GroupBoxProps extends ControlProps`) | `ref?: Ref<HTMLDivElement>` (via `extends ControlProps<HTMLDivElement>`) | Type-level break (charter §4) | Consumers who annotated `RefObject<HTMLElement>`/`createRef<HTMLElement>()` get a type error; retype to `HTMLDivElement`. Source-compatible for consumers who let the ref type infer or already used `HTMLDivElement`. Runtime unchanged (still the same `<div>`). **Recorded test migration:** the existing object-ref test (`group-box.test.tsx`, `createRef<HTMLElement>()`) is deleted as obsolete and replaced by a new `createRef<HTMLDivElement>()` test beside it. |
| — (no seam) | `labelProps?: LabelProps` (shared `Pick<TextProps,…>` from `shared/text-label`) | Additive (non-breaking, charter §2) | New per-instance typography override on the string-`label` path, spread **last** so a consumer value wins over the `headline`/`semibold`/`secondary` default. No effect when `label` is a `ReactNode` (passes through `TextLabel` unwrapped) or absent. |
| `children` TSDoc did not declare its role | `children` TSDoc carries the standard sentence "children role: `content`" (charter §8) | Contract clarification (non-breaking) | Documents the already-true content role; enables the candidate `children_role` gate. |
| `styles.css` (confirmed): no `--lq-group-box-track-h` / `--lq-group-box-thumb-h` present | Unchanged CSS; add a meta-test locking their absence; group-box stays out of `MOVING_THUMB_REGISTRY` | No break (audit §6.8 / §16.5 confirmed-clean + regression lock) | None. Prevents re-introduction of vestigial checker-only tokens. |

---

## Form — Phase 3 breaking-change table

No public **prop** is renamed. Every prop name (`pageBackground`, `title`, `header`, `footer`, `labelProps`, `children`) is already SwiftUI-faithful and charter-conformant (§2 seam is already `labelProps`; §5/§6 axes are n/a for a layout grouping). The breaks below are the DOM contract (§9), the ref type (§4), the phantom-prop drift (§6.10), and the two auto-wiring composability defects.

| # | Surface | Before | After | Kind | Consumer impact |
|---|---|---|---|---|---|
| 1 | `Form` root DOM attribute | `data-background="grouped\|hidden"` | `data-page-background="grouped\|hidden"` | DOM/CSS (§9) | Any consumer selecting `[data-background]` in custom CSS/tests must retarget. styles.css selector, 3 unit tests, 2 e2e assertions updated in lockstep. |
| 2 | `FormProps.ref` / `SectionProps.ref` | `Ref<HTMLElement>` (inherited default) | `Ref<HTMLDivElement>` (`ControlProps<HTMLDivElement>`) | Type-level (§4) | Source-compatible for consumers who annotated correctly; breaking for those who bound `RefObject<HTMLElement>`. Ref target unchanged at runtime (the `role="group"` div). |
| 3 | `FormBodyProps.ref` / `FormHeaderProps.ref` (Body/Header/Footer) | `Ref<HTMLElement>` | `Ref<HTMLDivElement>` | Type-level (§4) | Same as #2 for the three compound sub-components (all render a `div`). |
| 4 | `FormProps.formStyle` | Documented in spec.md (Variants + prop-map + Out-of-scope) as `"grouped"` single-member enum | Removed from spec.md; **never existed in code** | Spec/doc contract (§6.10 High) | No runtime break (the prop was phantom). Doc/`spec.lock` change only. A future form-presentation axis, if added, is `variant` per §6 — not `formStyle`. |
| 5 | `Form` auto-wiring → `Form.Body` `aria-labelledby`/`aria-describedby` | `cloneElement` **overwrites** any caller-supplied value | **Merges**: caller-supplied IDREFs preserved, Form's injected header/footer id appended (space-joined, deduped) | Behavioral (§7 A High) | Break only for a consumer relying on the old clobber. Fixes composability: caller's label AND the Header's label are now both announced. |
| 6 | `Form` auto-wiring → `Form.Header`/`Form.Footer` `id` | `cloneElement` **overwrites** any caller-supplied `id` with a generated one | Caller-supplied `id` preserved; the resolved id (caller's, else generated) is what the adjacent Body references | Behavioral (§7 A) | Break only for a consumer relying on the old clobber. Caller `id` now survives and drives the wiring. |
| 7 | `Form` direct children | Content-agnostic; arbitrary children accepted silently | **Strict direct slots** (children role `items`, §8): only `Section` / `Form.Body` / `Form.Header` / `Form.Footer`; any other child is a dev-mode `console.error` (first-wins/pass-through in prod, mirroring SegmentedControl) | Behavioral, dev-only (§7 P2) | No prod behavior change; dev consumers passing wrapper elements/arbitrary nodes now see a warning. Fragments still flatten via `Children.toArray`. |
| 8 | Package root exports | `FormBodyProps`, `FormHeaderProps` not exported | Both exported from `index.ts` | Additive (§7 P2) | Not breaking — enables consumers to type JSX props / narrow the compound-component types. |

---

## EmptyState — Phase 3 migration (breaking-change table)

v0 pre-release: breaking changes in-policy, NO compatibility aliases. EmptyState's public prop *names* are already Apple-faithful idiomatic React (`ContentUnavailableView(_ title:, systemImage:, description:, actions:)` → `title` + `icon` + `description` + `children` accessory slot), so there are **zero prop renames**. The breaks below are behavioral/semantic and spec-truthfulness fixes.

| Aspect | Before | After | Breaking? | Consumer migration |
| --- | --- | --- | --- | --- |
| Prop names (`title`, `description`, `icon`, `children`, `className`, `ref`) | as shipped | unchanged | No | none — surface already conforms to charter §1/§5/§6/§7 (non-interactive, no distribution/variant/size axis) |
| Slot presence guard for `description` / `icon` / `children` | rendered when `value !== undefined`; `null` produced an empty labelled node + a dangling `aria-describedby` (GroupBox-class bug, audit §7) | rendered when `value != null` via the shared presence helper (both `undefined` and `null` mean "absent") | **Yes (behavioral)** | omit or pass `null`/`undefined` to hide a slot — now identical. Callers that relied on `description={null}` emitting an empty described node must pass real content |
| `EmptyStateProps` type declaration | spec.md L107 `interface EmptyStateProps extends Omit<ControlProps, "ref">` (contradicts spec L139 and impl L58) | `interface EmptyStateProps extends ControlProps` — `ref?: Ref<HTMLElement>` targets the `<section>` root (charter §4; no narrower DOM interface than `HTMLElement` exists) | No (additive — impl already forwarded ref) | `ref` is now part of the documented, typed contract |
| Internal `useGlass` engine seam | `useGlass({ material: "clear", perf: "low" })` called then discarded (renders no `lq-glass`) | removed; EmptyState no longer participates in the glass engine lifecycle | No (internal — `material`/`perf` never public; `ControlProps` not `PresentationalProps`) | none |
| `glass_required` gate | keys on `useGlass`/`lq-glass`/`GlassPrimitive` markers with no exemption | EmptyState added to the non-glass presentational registry (coordinated with GroupBox/Text/Form, audit §7 L265) | No (build-time) | none |
| CSS `.lq-empty-state-status` / `role="status"` "search variant" comment (styles.css ~5138–5140, echoed in title/description comments ~5215/5228) | stale comment implies a polite live-region wrapper the "search variant" uses | comment deleted; contract: **no** `role="status"`, no live region, "search" is a composed `described` state not a variant | No | none |

---

## Text — Phase 3 breaking-change table

| # | Change | Old surface | New surface | Runtime break | Type break | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `ref` narrowed to the rendered element, conditional on `as` (charter §4 rule 3 + applicability row "conditional on `as`") | `ref?: Ref<HTMLElement>` on non-generic `TextProps` | `TextProps<As extends TextElement = "span">` with `as?: As` and `ref?: Ref<HTMLElementFor<As>>` (`HTMLSpanElement` default, `HTMLParagraphElement` for `p`, `HTMLPreElement` for `pre`, `HTMLElement` for `code/sub/sup/em/i/b/strong`, `HTMLDivElement` for `div`) | No — still forwards to the same rendered node | Yes — source-compatible for correctly-annotated consumers (`Ref<HTMLSpanElement>` default), breaking for anyone who bound `RefObject<HTMLElement>` explicitly. Ripples to `shared/text-label.tsx` (`TextLabelProps = TextProps` resolves to the `span` default; still compiles) | Charter §4 migration note: "narrowing is source-compatible for consumers who annotated correctly, breaking for those who bound `RefObject<HTMLElement>`." |
| 2 | `TextColor` union gains `'inherit'`; prop type simplifies from `TextColor \| 'inherit'` to `TextColor` | `type TextColor = 'primary'\|'secondary'\|'tertiary'\|'quaternary'`; `color?: TextColor \| 'inherit'` | `type TextColor = 'primary'\|'secondary'\|'tertiary'\|'quaternary'\|'inherit'`; `color?: TextColor` | No — impl already emits `data-color="inherit"` | Type-surface only — call-site compatible; exported-type consumers doing an exhaustive `switch`/match over `TextColor` gain a new member | Audit §7 P2 / spec §States line 92 already documents `inherit`; code catches up to spec. |
| 3 | Caption Dynamic-Type trio restored | `.lq-text[data-variant="caption"] { font-size: var(--lq-font-size-caption1) }` (single leg) | full trio: `font-size: --lq-font-size-caption1; line-height: --lq-line-height-caption1; letter-spacing: --lq-letter-spacing-caption1` | Visual/metrics change for caption text (line-height + tracking now applied) | No | Not an API break, but shifts the committed Playwright baseline — the Default story caption row re-renders; requires a canonical re-baseline. |
| 4 | Storybook controls widened to the full surface | `color` options `['primary','secondary','tertiary','quaternary']`; `as` options `['span','p','strong','em','code']`; `COLORS` const omits `inherit` | `color` gains `inherit`; `as` gains `div,b,i,pre,sup,sub` (all 11); `COLORS` includes `inherit` | No | No | Story/dev-surface only; no shipped-API change. |

No public **prop renames**: every Text prop already maps 1:1 to its SwiftUI modifier and is idiomatic React — see specChanges for the full mapping table and the reason each name is kept.

---

## Label — Phase 3 breaking-change table

| # | Surface | Before | After | Break class | Who is affected |
|---|---|---|---|---|---|
| 1 | Prop | `titleProps?: LabelTextProps` | `labelProps?: <shared Text-seam Pick>` | Prop rename (no alias, v0) | Any consumer passing `titleProps={...}` — must rename to `labelProps`. Runtime + type break. |
| 2 | Public type | `export type LabelTextProps` (index.ts:80, label.tsx:38/42) | removed | Type removal (no alias) | Consumers importing `LabelTextProps` — must switch to `LabelProps["labelProps"]` (seam is reachable structurally). |
| 3 | Inherited `ref` type | `Ref<HTMLElement>` (via `extends ControlProps`) | `Ref<HTMLSpanElement>` (via `extends ControlProps<HTMLSpanElement>`) | Type narrowing | Consumers who bound `RefObject<HTMLElement>` to Label's `ref`; source-compatible for correctly-annotated `HTMLSpanElement`/inference. No runtime change (already the root span). |
| — | `title` / `icon` / `variant` / `as` / `className` / `data-variant` | unchanged | unchanged | none | SwiftUI-faithful already (`title`/`icon` = init labels; `variant` = charter §6 LabelStyle axis; `as` = web-only Text affordance). No rename warranted. |

---

## LabeledContent — Phase 3 breaking changes

Charter: `docs/api-conventions.md`; audit: `docs/audit-2026-07-unified.md` §7 (P2, line 266) + cross-component items 1/7/8. v0, no back-compat shims. Kinds: **rename** (same behaviour, new name/attribute), **addition** (new surface), **behavior** (same name, changed runtime contract).

**No prop is renamed** — `label`, `value`, `children`, `align` are already SwiftUI-faithful (`init(_ titleKey:, value:)`, `@ViewBuilder content:` → `children`, `@ViewBuilder label:` → `label`; `align` is a documented web-only axis with no SwiftUI analogue). The migration is a ref retype, two additive typography seams, and a dev-mode exclusivity warning.

| Old API | New API | Kind | Migration note |
| --- | --- | --- | --- |
| `LabeledContentProps extends ControlProps` → `ref?: Ref<HTMLElement>` (bare); `useForwardedRef<HTMLElement>` | `LabeledContentProps extends ControlProps<HTMLDivElement>` → `ref?: Ref<HTMLDivElement>`; `useForwardedRef<HTMLDivElement>` | behavior (type) | Ref narrows to the concrete `role="group"` root (charter §4 rule 1/2; audit §7 item 7 — only TextField narrowed before). **No runtime retarget** — the ref already lands on that same `<div>`. Source-compatible for consumers who annotated `Ref<HTMLDivElement>`/inferred; breaking for those who bound `RefObject<HTMLElement>`. |
| *(no typography override on the label)* | `labelProps?: LabelProps` | addition | Charter §2 seam (audit §7 item 1). Shared `Pick<TextProps, "variant"\|"weight"\|"color"\|"tint"\|"tracking"\|"transform"\|"italic"\|"lineHeight"\|"wrap">` from `shared/text-label`, spread **last** into the label `TextLabel` (default `color="primary"`), so a consumer override wins. Applies only to a `string\|number` label; a composite `ReactNode` label passes through unwrapped and owns its own typography. |
| *(no typography override on the value)* | `valueProps?: LabelProps` | addition | Charter §2 rule 3 secondary seam (`valueProps` for LabeledContent's value readout). Same shared `Pick`, spread **last** into the value `TextLabel` (default `color="secondary"`). Applies only to a `string\|number` `value` or bare `string\|number` `children`; a `ReactNode` child passes through unwrapped. |
| `value` + `children` both supplied → `value` silently wins (`value !== undefined`); `value=""` (empty) silently swallows `children` | both supplied → **dev-mode `console.error`** warning; production fallback unchanged (`value` wins, `value !== undefined` retained so a legitimate empty-string value still renders) | behavior | Charter §8 ("exclusivity enforced in dev, fixes `value=""` silently winning"); audit §7 P2 line 266. Mutual exclusivity was undocumented and unenforced. Dev now surfaces the misuse via the call-time `console.error` pattern (Alert/SegmentedControl); the deterministic value-wins fallback is documented, not silent. |
| `children` role undeclared (five-way `ReactNode` ambiguity) | `children` TSDoc declares *"children role: `content`"* (charter §8) | rename (contract/doc) | The value area is the free-form `content` slot, exclusive with `value`. No runtime change; makes the axis checkable (`children_role` candidate gate). |
| exports: `LabeledContentAlign`, `LabeledContentProps`, `ControlProps` (re-export) | + reference the shared `LabelProps` Pick (imported from `shared/text-label`, exported once at package scope) | addition | `labelProps`/`valueProps` are typed by the shared `LabelProps` Pick (charter §2 rule 2 — one shape, one export site). No new per-component type is minted. |

**Unchanged / confirmed-conforming:** stays `extends ControlProps<…>` (**not** `SizedControlProps`) — non-sizable, no `size`, no `tint`, no `material`/`perf` (charter §7 type-hierarchy signal). `data-align` attribute name equals the `align` prop name (charter §9). `align` is not `variant`/`distribution` (charter §5/§6 — different axis). No `onChange`/activation callback (non-interactive; charter §1).

---

## Divider — Phase 3 breaking-change table

| # | Change | Before | After | Kind | Consumer impact | Migration |
|---|--------|--------|-------|------|-----------------|-----------|
| 1 | Public `ref` narrowed to the concrete root element (charter §4 rules 1/2/4; §4 applicability row: Divider → `Ref<HTMLDivElement>` → `role="separator"` root) | `DividerProps extends ControlProps` ⇒ inherited `ref?: Ref<HTMLElement>` | `DividerProps extends ControlProps<HTMLDivElement>` ⇒ `ref?: Ref<HTMLDivElement>` | Type-level breaking (no runtime change) | Source-compatible for consumers who left the ref inferred or used `useRef<HTMLDivElement>(null)`; breaks consumers who bound `RefObject<HTMLElement>` / `createRef<HTMLElement>()` (invariant `current` ⇒ not assignable to `Ref<HTMLDivElement>`) | Retype the ref holder to `HTMLDivElement` (`useRef<HTMLDivElement>(null)` / `createRef<HTMLDivElement>()`) |

No public prop is renamed. `orientation` is already Apple-faithful + idiomatic React: SwiftUI `Divider()` is parameter-less and infers its axis from the enclosing stack (`VStack`⇒horizontal, `HStack`⇒vertical); the web has no implicit container axis, so the axis is promoted to an explicit `orientation` prop that mirrors ARIA `aria-orientation`. Charter §5 ("Divider — orientation axis is separate") and §6 ("no variant; conforms") both bless the name. `className` is unchanged; there is no `style`/`tint`/`size`/`variant`/`distribution`/`onPress`/`labelProps`/`disabled`/`children` surface to rename (§1–§8 all mark Divider n/a).
