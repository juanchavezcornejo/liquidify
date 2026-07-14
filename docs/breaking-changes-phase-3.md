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
