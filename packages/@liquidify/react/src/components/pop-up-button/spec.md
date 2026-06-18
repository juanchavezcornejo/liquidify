# Pop-up Button

A glass overlay menu control rendering Apple's Liquid Glass material via the
shared `<Popover>` primitive, with SwiftUI-grade fidelity across iOS 26,
iPadOS 26, and macOS 26. The web analogue of SwiftUI `Menu` (pull-down /
action form) and `Picker(…).pickerStyle(.menu)` (selection pop-up form).

## Purpose

A compact trigger that opens a floating Liquid Glass panel listing either
selectable options (the selection pop-up form) or action items (the action
menu / split-button form). The closed trigger is a capsule-shaped button
with a label and a trailing `chevron.up.chevron.down` glyph; the open panel
is a frosted-glass listbox or menu anchored above the trigger. The trigger
label and chevron adopt the system accent tint; the open panel chrome stays
neutral regardless of tint.

This component covers the **`Menu` / pull-down button family**: action menu
(`Menu(title:content:)`), split-button menu
(`Menu(content:label:primaryAction:)`), and selection pop-up
(`Picker(…).pickerStyle(.menu)` rebranded as the trigger-kind variant). It
builds exclusively on the shared `<Popover>` primitive
(`src/overlay/overlay.tsx`); no per-component overlay is invented.

The SwiftUI analogues are `Menu` (all action/split-button forms) and
`Picker` with `.pickerStyle(.menu)` (the selection pop-up form). Picker's
other styles (`inline`, `wheel`, `navigationLink`, `palette`) are owned by
the `picker` component and are out of scope here.

## Anatomy

The root is a wrapper `<div>` carrying `data-variant`, `data-tint`,
`data-disabled`, and `data-state` attributes. It renders no ARIA role of its
own; the ARIA contract is split between the `<Popover.Trigger>` and
`<Popover.Content>` sub-elements.

Inside the root, the control consists of two collaborating surfaces:

1. **Trigger** — a `<Popover.Trigger>` (renders a native `<button>`) with:
   - `aria-haspopup="listbox"` for the selection pop-up variant;
     `aria-haspopup="menu"` for the action-menu and split-button variants.
   - `aria-expanded` and `aria-controls` wired automatically by the
     `<Popover>` primitive.
   - A label slot (left-aligned text, `--lq-color-accent` by default, coloured
     by `data-tint` when tinted).
   - An optional leading icon slot (`icon?: ReactNode`) for the split-button /
     custom-label form (e.g. `arrow.up.forward.app` glyph in the demo).
   - A trailing `aria-hidden` chevron glyph (`chevron.up.chevron.down`),
     sized `--lq-icon-size-small`, coloured by the same `data-tint` axis.
   - For the **split-button** variant (`onPrimaryAction` present): the label
     area fires `onPrimaryAction` directly; a separate `aria-label="Show menu"`
     disclosure `<button>` to its right opens the panel (see Variants).

2. **Panel** — a `<Popover.Content material="frosted">` portalled to
   `document.body` when open. This is the **only** glass surface in the
   component; the trigger is not glass. The panel carries:
   - `role="listbox"` (selection pop-up) or `role="menu"` (action / split
     forms), supplied by the component (not the consumer).
   - `aria-label` from the trigger's accessible name (forwarded).
   - `--lq-radius-large` corner radius; `--lq-shadow-ambient-*` drop shadow.
   - Option rows: `role="option" aria-selected` (listbox) or `role="menuitem"`
     (menu). The selected option (listbox only) renders a leading `aria-hidden`
     checkmark glyph in `--lq-color-accent`. A `role="destructive"` item
     renders its label in the system-red destructive token.

The `<Popover>` primitive owns portal rendering, Escape dismiss, outside-click
dismiss, and focus-restore — `<PopUpButton>` never re-implements these
(ADR-0016). A ref is forwarded to the outer root `<div>`.

## Variants

The `variant` prop (`variant?: "selection" | "action" | "split"`, default
`"selection"`) selects the trigger kind. It is resolved via the
`data-variant` attribute selector in CSS and determines the ARIA haspopup
type and the value-triad surface.

| Variant | SwiftUI construct | Trigger behaviour | Panel role |
|---------|-------------------|-------------------|------------|
| `"selection"` | `Picker(…).pickerStyle(.menu)` | Label shows current value; selected option has a ✓ marker; `onChange` fires on pick. `aria-haspopup="listbox"`. | `role="listbox"` |
| `"action"` | `Menu("Options"){ Button(…) }` | Fixed label (no value display); no persistent selection; `aria-haspopup="menu"`. | `role="menu"` |
| `"split"` | `Menu(content:label:primaryAction:)` | Label area fires `onPrimaryAction`; a separate disclosure `<button aria-label="Show menu">` opens the panel. `aria-haspopup="menu"` on the disclosure. | `role="menu"` |

The orthogonal `tint` axis (`tint?: LiquidColor`) recolours the trigger
label and chevron only; it is not a variant. The open panel chrome stays
neutral regardless of tint.

Item-level role: `PopUpItem.role?: "destructive"` causes that item's label
to render in `--lq-color-system-red-default-{light,dark}` (the system-red
destructive token); the panel position and literal text also carry the
semantic meaning (ADR-0019).

### SwiftUI → React prop map

| SwiftUI `Menu` / `Picker` | React `<PopUpButton>` | Notes |
|---|---|---|
| `Picker(_ titleKey:, selection: Binding<V>, content:)` / `Picker(_ title: S, selection:, content:)` | `label?: ReactNode` + `value?: string` + `defaultValue?: string` + `onChange(next: string)` | Selection pop-up form only (`variant="selection"`). `Binding<V>` splits into controlled `value` + `onChange`; `defaultValue` seeds uncontrolled (default `items[0].value`). String-keyed, single-select (ADR-0015). |
| `@State sel = "Medium"` | `defaultValue?: string` (default `items[0].value`) | Uncontrolled seed for selection form. |
| `Text($0).tag($0)` over `["Small","Medium","Large"]` | `items: PopUpItem[]`, where `PopUpItem = { value: string; label: ReactNode; disabled?: boolean; icon?: ReactNode; role?: "destructive"; onSelect?: () => void }` | `.tag` → `value`; `Text`/`Label` → `label`; `Label(systemImage:)` → `icon`; `role: .destructive` → `role: "destructive"`; action callback → `onSelect`. |
| `Menu(_ titleKey:, content:)` / `Menu(_ title: S, content:)` | `label: ReactNode` (fixed trigger text, e.g. `"Options"`) | Action menu form (`variant="action"`). Trigger label is not a current-value display. |
| `Menu(content:, label:)` | `label: ReactNode` (custom node) | Custom trigger label, e.g. `Label("Open", systemImage:)` for leading icon + text. |
| `Label("Open", systemImage: "arrow.up.forward.app")` | `icon?: ReactNode` (leading trigger icon) + `label: ReactNode` | Leading icon slot on the trigger (split / custom-label form). |
| `Menu(content:, label:, primaryAction:)` | `onPrimaryAction?: () => void` | Split-button form (`variant="split"`): presence of this prop converts the trigger — label area fires `onPrimaryAction`; a separate disclosure opens the menu. |
| `.pickerStyle(.menu)` | `variant="selection"` (implicit — `.menu` IS the selection variant) | No `style` axis; the menu popover is the whole control. |
| `.tint(color)` over `systemTints` | `tint?: LiquidColor` (the 13 `LIQUID_COLORS`) | Colours the trigger label and chevron only; the opened panel stays neutral. |
| `.disabled(true)` | `disabled?: boolean` | Whole-control disable: `data-disabled` + `aria-disabled` + `pointer-events: none` + removed from tab order. |
| `Button("Delete", role: .destructive)` | `PopUpItem.role?: "destructive"` | Red label in panel; position + literal text are non-colour cues (ADR-0019). |
| `Popover` open/close | `open? / defaultOpen? / onOpenChange?` (forwarded to `<Popover>`) | The `<Popover>` primitive's own controlled triad (ADR-0015/0016); the component forwards, not re-implements. Default `defaultOpen = false`. |
| `.menuStyle(_:)`, `.menuOrder`, `.menuActionDismissBehavior`, `.menuIndicator` | — (deferred) | Not exercised in the demo; out of scope v1. |

## States

The state machine applies to the whole control. Per-item `disabled` is an
additional per-row attribute (not a runtime state transition).

| State | Behaviour |
|-------|-----------|
| `idle` | Trigger closed; label + chevron in accent tint (or muted gray when disabled). `data-state="idle"`. |
| `open` | Panel visible; trigger has `aria-expanded="true"`; `data-state="open"`. |
| `focused` | `:focus-visible` ring on the focused trigger or panel row; visible on keyboard only. |
| `disabled` | Whole-control: `data-disabled`; `aria-disabled="true"`; label + chevron drop to `--lq-color-label-tertiary` (muted gray); `pointer-events: none`; removed from tab order. |
| `item-disabled` | Per-item: `PopUpItem.disabled = true`; option greyed; `aria-disabled` on that row; skipped by keyboard navigation. |

Full transition matrix:

| From → To | Trigger |
|-----------|---------|
| `idle → open` | Trigger click / `Enter` / `Space` / `↓` on trigger |
| `open → idle` | Option selected / `Escape` / outside-click / `Tab` leaves panel |
| `idle → focused` | `Tab` brings keyboard focus to the trigger |
| `focused → idle` | `Tab` moves focus out |
| `idle → disabled` | `disabled` prop becomes `true` |
| `disabled → idle` | `disabled` prop becomes `false` |
| `open → focused` | Focus moves inside panel (first item / current value) |
| `focused → open` | Focus is inside panel; trigger remains `aria-expanded="true"` |
| `any → item-disabled` | `PopUpItem.disabled` is `true` (per-row attribute; not a runtime transition) |

## Sizes

**Not sizable.** `PopUpButtonProps extends TintableControlProps` (ADR-0023) —
no `size` axis; geometry is fixed. `PopUpButtonDemo.swift` applies no
`.controlSize(...)` and provides no per-size reference frames. The strings
`"Small"` / `"Medium"` / `"Large"` are Picker **option values**, not
`ControlSize`s — the `size_sized_controls_only` checker is satisfied because
the base is `TintableControlProps` (which extends `ControlProps`, which carries
no `size`). On coarse pointers the trigger and each panel row clamp up to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`.

## Interaction

- **Controlled triads (ADR-0015):**
  1. **Selection value (selection variant only) — string triad:** `value?:
     string` (controlled), `defaultValue?: string` (uncontrolled seed, default
     `items[0].value`), `onChange(next: string)`. Passing `value` switches to
     controlled; else `defaultValue ?? items[0].value` seeds internal state.
     `onChange` fires the newly-selected item's `value` string. The action and
     split variants have **no value triad** — items fire `onSelect`; do not
     synthesize a selection for them.
  2. **Open/closed — owned by `<Popover>`:** `open? / defaultOpen? /
     onOpenChange?` forwarded to the `<Popover>` primitive (`overlay.tsx:36`).
     Default `defaultOpen = false`. The component never re-implements dismiss
     or focus-restore (ADR-0016).
- **Trigger pointer:** click opens/closes the panel; `<Popover>` primitive
  handles the toggle.
- **Split-button:** label area fires `onPrimaryAction` on click; the separate
  disclosure `<button>` beside it opens the panel.
- **Panel — selection (listbox) keyboard (APG Select-Only Combobox):**
  - Trigger: `Enter` / `Space` / `↓` open; `Esc` close (focus restored to
    trigger by `<Popover>`).
  - Inside listbox: `↑`/`↓` move active option; `Home`/`End` first/last;
    `Enter` selects + closes; `Esc` closes without change; disabled rows skipped;
    no wrap (clamp at ends). Typeahead (first-character match) moves focus.
- **Panel — action/split (menu) keyboard (APG Menu Button):**
  - Trigger / disclosure: `Enter` / `Space` / `↓` open.
  - Inside menu: `↑`/`↓` navigate `menuitem`s; `Enter`/`Space` activate +
    close; `Esc` close; `Home`/`End` first/last; disabled rows skipped.
- **Dismiss:** outside pointer-down and Escape are handled entirely by the
  `<Popover>` primitive; the component does no additional dismiss work.
- **No liquid-lens motion.** Unlike Toggle/Slider/Segmented/Picker, this
  control has no traveling indicator — its only motion is the `<Popover>`
  panel present/dismiss. Do NOT graft `useLiquidLens` onto this control.
- **Reduced-motion:** the `<Popover>` primitive's open/close settle honours
  `prefers-reduced-motion: reduce` (snap, no scale/fade). No component-level
  reduced-motion work is needed.
- **Touch:** 44pt minimum hit target (`--lq-hit-target-touch`) on the trigger
  and each panel row via `(pointer: coarse) and (hover: none)`.
- **Disabled:** `pointer-events: none`; not focusable (`tabIndex={-1}`);
  label + chevron muted to `--lq-color-label-tertiary`.

## Accessibility

- **ARIA roles (WAI-ARIA APG):**
  - **Selection pop-up (`variant="selection"`)** — APG *Select-Only Combobox
    / Listbox-button*: `<Popover.Trigger>` is a `<button>` with
    `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` wired by the
    primitive. `<Popover.Content>` carries `role="listbox"`; each row
    `role="option"` + `aria-selected`; the selected row shows a leading
    `aria-hidden` checkmark glyph.
  - **Action menu (`variant="action"`)** — APG *Menu Button*: trigger
    `<button>` with `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`;
    `<Popover.Content role="menu">`; each item `role="menuitem"`.
  - **Split button (`variant="split"`)** — the label `<button>` fires
    `onPrimaryAction` (no `aria-haspopup`); a separate disclosure
    `<button aria-label="Show menu" aria-haspopup="menu" aria-expanded
    aria-controls>` beside it opens the panel with `role="menu"`. Both
    buttons are tab stops.
- **Accessible name (required):** `aria-label` or `aria-labelledby` on the
  trigger `<button>` (or a `label` prop); the control renders no group text of
  its own (mirrors picker/segmented pattern, ADR-0017).
- **Keyboard map summary:**
  - Trigger: `Enter`, `Space`, `↓` open; `Esc` close (focus restored to
    trigger by `<Popover>`).
  - Listbox (selection): `↑`/`↓` move + select active; `Home`/`End`;
    `Enter` confirm + close; `Esc` close; disabled rows skipped; no wrap.
  - Menu (action/split): `↑`/`↓` navigate; `Enter`/`Space` activate + close;
    `Esc` close; `Home`/`End`; disabled rows skipped.
  - Split disclosure: `Enter`/`Space` open; `↓` open; `Esc` close.
- **Focus order:** trigger (or split label + disclosure) is one or two tab
  stops; opening moves focus into the panel (first item / current value);
  closing restores focus to the trigger — all handled by the `<Popover>`
  primitive.
- **`aria-disabled`:** whole-control disabled uses `aria-disabled` +
  `data-disabled` + native `<button disabled>` on the trigger (removes it
  from tab order). Per-item disabled uses `aria-disabled` on that row.
- **Color-only (ADR-0019):** the destructive item must not rely on red alone —
  the menu position and the literal label text (`Delete`) also carry the
  semantic meaning. Selection is conveyed by the ✓ glyph + `aria-selected`,
  not colour. The `-ic` increased-contrast palette is automatic via the token
  cascade (`data-glass-contrast`); the component names no `-ic` colour
  (ADR-0024).
- **Focus ring:** WCAG 2.2 SC 2.4.13 two-stop `box-shadow` on
  `:focus-visible`: 2px halo of `--lq-color-bg-primary` immediately around
  the element, then 2px ring of `--lq-color-accent` outside it. The ring
  follows the `tint` axis when tinted.
- **Contrast:** Apple HIG system-colour pairings; e2e axe gate downgrades
  `color-contrast` to a warning per ADR-0005 (`runAxeWithHigPolicy`).

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no
raw px or colour literals, no absolute units (`px`/`pt`/`em`/`cm`/`mm`/`pc`/
`in`) in component source (ADR-0003 / ADR-0025). Resolution is via `data-*`
attribute selectors in the component CSS, not inline `style` (only the
engine's glass custom-prop carve-out via `<Popover.Content>` → `useGlass`
is permitted inline).

- **Trigger label + chevron (default, untinted):** `--lq-color-accent`
  (system blue). Cite: `light/overview--top.png` (blue `Medium ⌄`).
- **Trigger under `.tint`:** the chosen system colour via `data-tint`
  selectors, reused from the Toggle `data-tint` pattern — colours the trigger
  label and chevron only. The 13 tint colours map to
  `--lq-color-system-<tint>-default-{light,dark}`. Cite:
  `*/overview--top.png` (13 tinted triggers) vs `*/tint-palette--menu-open.png`
  (neutral panel).
- **Chevron glyph:** `aria-hidden`; sized `--lq-icon-size-small`; coloured by
  the same `data-tint` / `--lq-color-accent` axis as the label.
- **Open panel (glass):** `<Popover.Content material="frosted">`; the
  four-layer `--lq-glass-*` surface is engine-owned via `useGlass`; the
  component never references `--lq-glass-*` directly. Radius
  `--lq-radius-large`; drop shadow `--lq-shadow-ambient-*`.
- **Selected-option checkmark (selection variant):** `--lq-color-accent`;
  sized `--lq-icon-size-small`; `aria-hidden="true"`. Cite:
  `light/menu-style-picker--open.png` (✓ on `Medium`).
- **Destructive item text:** `light-dark(var(--lq-color-system-red-default-light),
  var(--lq-color-system-red-default-dark))`; visibly brighter in dark for
  contrast. Cite: `light/menu-button--open.png`, `dark/menu-button--open.png`.
- **Panel item text (default):** `--lq-color-label-primary`; panel chrome
  stays neutral regardless of trigger tint.
- **Disabled trigger:** label + chevron drop to `--lq-color-label-tertiary`
  (muted gray). Cite: `*/disabled--state.png`.
- **`--lq-pop-up-button-pad`:** the single component-local padding token
  feeding BOTH block and inline axes of the trigger button (ADR-0026
  `padding_symmetry`).
- **Trigger geometry:** `--lq-pop-up-button-pad` (padding both axes);
  `--lq-radius-pill` (capsule trigger radius); `--lq-icon-size-small`
  (chevron + checkmark glyph size); `--lq-hit-target-touch` (44pt coarse
  pointer clamp); composed from `--lq-space-*`.
- **`-ic` increased contrast** (ADR-0019/ADR-0024) is colour-only and handled
  by the token cascade; the component never hand-names an `-ic` colour.

The only glass in the component is the open panel's `<Popover.Content>`,
which owns `--lq-glass-*` through the engine. The trigger is not glass. Any
token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the iOS
44pt touch clamp and the frosted-glass popover are the iOS defaults; both
light and dark schemes are required).

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (Pop-up
Button has none). The component renders at its single fixed geometry inside
each viewport; the matrix asserts every (platform, viewport) cell is visited
by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Platform-specific notes:
- **iOS/iPadOS:** 44pt touch targets enforced on trigger and each panel row.
  The pop-up panel is the shared `<Popover>` frosted glass panel (same as
  macOS). HIG source: [iOS 26 Pop-up Buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons).
- **macOS:** The `"action"` (pull-down) and `"selection"` (pop-up) menu forms
  are the primary macOS forms. HIG source: [macOS 26 Pop-up Buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons)
  and [macOS 26 Pull-down Buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons).
- **iPadOS:** same behaviour as iOS; popover panel positions relative to the
  trigger (anchored to the trigger's layout position in the viewport).

Initial Playwright coverage captures the default selection variant (closed,
light + dark) across the five viewports on Chromium per scheme; variant ×
state × platform parametrisation is a v0.1 follow-up (LQ-tbd), consistent
with Toggle / Slider / Segmented / Picker.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default selection variant (closed/rest, light + dark) is captured on
   Chromium across the 5 viewport widths as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005. Full (variant × state × platform) matrix
   coverage is the v0.1 follow-up (LQ-tbd).
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on
   the diff returns no Major+ findings, or each is annotated `won't-fix` with
   an ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, and `mutation_probe.py` all green
   (`PopUpButtonProps extends TintableControlProps`, declares no
   `material`/`perf`/`size`; glass is on `<Popover.Content>` only; tint
   typed as `LiquidColor`).
7. The shared `<Popover>` primitive (`src/overlay/overlay.tsx`) is reused for
   all three variants — no per-component overlay is invented.
8. The split-button disclosure `<button aria-label="Show menu">` is confirmed
   reachable by keyboard (Tab stop) and announces correctly via screen-reader.

## Out of scope

- **`size` axis** — `PopUpButtonProps extends TintableControlProps` (not
  `SizedControlProps`, ADR-0023); no `size` prop. The demo screen exercises
  no `.controlSize(…)`.
- **Picker non-menu styles** — `inline`, `wheel`, `navigationLink`, `palette`
  are owned by the `picker` component; this component handles only the
  `.menu` trigger-kind (the selection variant).
- **Split-button menu-list capture** — the `Open in New Window` / `Open in Tab`
  menu list was not captured in the sim (the label tap fired the empty
  `primaryAction{}` and the disclosure was not tapped per the no-thrash rule).
  The split-button is specified by API but its open-menu visual is a v0.1
  follow-up (LQ-tbd).
- **`.menuStyle(_:)`, `.menuOrder`, `.menuActionDismissBehavior`,
  `.menuIndicator`** — not exercised in the demo; deferred.
- **Multi-level / submenu** — nested `Menu` within a `Menu` is out of scope.
- **Typeahead** — first-character matching is an optional APG enhancement;
  not required for v1 green.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the panel glass is the
  engine's `useGlass`, no custom shader.
- **`asChild` / Slot composition** — omitted; the control has fixed internal
  elements (ADR-0016).
- **Real icon set** — `icon?: ReactNode` on the trigger and `PopUpItem.icon`
  accept any `ReactNode`; consumers pass the LQ-710 `<Icon>` or any node. A
  glyph registry is a follow-up.

---

**Spec sign-off:** pending human review · LQ-720
