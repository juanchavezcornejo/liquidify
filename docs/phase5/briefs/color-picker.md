# ColorPicker — behaviour brief

Authoritative behaviour synthesis for the new `ColorPicker` component. Inputs:
the demo-app screen **"Color Picker"** Swift source (naming authority,
`~/Projects/demo-app/Sources/Screens/Controls/ColorPickerDemo.swift`), the
authentic iOS-26 simulator render (`refs/sim/color-picker/{light,dark}/`, the
fidelity oracle per ADR-0027), and the captured `sim-brief.md`. Apple's
`developer.apple.com/documentation/swiftui/colorpicker` and the Color Wells HIG
page are both JS-rendered and returned no machine-readable body this pass — API
shape below is reconstructed from the demo source plus established SwiftUI
signatures and is flagged where a claim is inference rather than source-cited.
This is design-intent research, not a locked spec; the numbered open questions
are for the human before `/plan-spec`.

## SwiftUI surface

The demo instantiates one type, `ColorPicker`, four ways across four
`DemoSection`s. There is **no** `ColorPickerStyle`, no `.controlSize`, no
`.tint`, and no `VariantGrid` participation (grep-confirmed absent from
`VariantGrid.swift`'s `controlSizes`/`systemTints`/`Stateful`/`SizeSweep`/
`TintSweep`) — so the component carries **no size axis and no tint axis**, like
Picker v1.

**States (from source + render):**

- `idle` — closed row: a circular colour well (swatch). Render truth:
  `light/overview.png`, `dark/overview.png`.
- `open` — tapping the well presents the system colour sheet
  (`light/with-label--sheet-grid.png` and siblings).
- `disabled` — `.disabled(true)` on the third "Fill" swatch. **Interactive-only
  in the demo:** the disabled well is visually identical to an enabled one (same
  rainbow rim + green fill, no dimming) and simply does not open on tap
  (`overview.png`, both themes; confirmed via `describe` showing the a11y tree
  unchanged after tapping it). This cuts against the library's usual
  disabled-dimming convention — see Open question 2.
- `focused` — not observable on the simulator (touch); a web `:focus-visible`
  ring is a web-platform addition, not a SwiftUI render fact.

**Label variants (orthogonal to state):**

- Leading text label + trailing well (`ColorPicker("Stroke", …)`).
- `.labelsHidden()` — well only, no text (the "Fill" HStack).
- Custom `label:` closure — arbitrary content, here `Label("Brush color",
  systemImage: "paintbrush.fill")` renders leading glyph + text +
  trailing well (`light/custom-label--sheet.png` for the opened sheet;
  `overview.png` for the closed row).

**Options:**

- `supportsOpacity: Bool` — the only real configuration knob. When true
  (default), the sheet carries an OPACITY row (checkerboard→opaque track, %
  readout); when false the alpha channel is absent entirely from every sheet tab
  (`light/opacity--false-sheet.png`, `dark/opacity--false-sheet.png` show no
  OPACITY row).

**Sizes → SIZE_SCALE:** none. `ColorPicker` exposes no `.controlSize` in the
demo and is absent from the size sweep, so v1 ships a single fixed size and the
spec's `## Sizes` uses the non-sizable boilerplate (no `size` prop; no `mini/
small/regular/large/xlarge` mapping). Do **not** invent a size axis.

**Key modifiers observed:** `.labelsHidden()`, `.disabled(true)`. Constructor
params observed: `titleKey`, `selection:`, `supportsOpacity:`, trailing
`label:` closure.

## API map

The `## Variants` section of the spec should carry this as its
`### SwiftUI → React prop map`. Names mirror the Swift vocabulary verbatim where
one exists (`supportsOpacity`, not "allowAlpha") per the CLAUDE.md Swift-fidelity
rule.

| SwiftUI `ColorPicker` | React `<ColorPicker>` | Notes |
|---|---|---|
| `ColorPicker(_ titleKey: LocalizedStringKey, selection: Binding<Color>, supportsOpacity: Bool = true)` | `aria-label` / `aria-labelledby` (from `label`) + `value?` + `onChange` + `supportsOpacity?` | `titleKey` → accessible name / visible leading label; `selection` binding splits into the controlled triad (below). |
| `ColorPicker(selection:, supportsOpacity:, label: () -> some View)` | `label?: ReactNode` (custom content) | The custom-label overload. A string/number label routes through the `Text` primitive (`color="inherit"`, ADR-0028); an element label passes through unwrapped. `Label(systemImage:)` → leading icon + text. |
| `selection: Binding<Color>` | `value?: string` + `defaultValue?: string` + `onChange(next: string)` | Controlled triad (ADR-0015). Colour serialised as a hex string — `#RRGGBB`, or `#RRGGBBAA` when `supportsOpacity` (see Controlled/uncontrolled + Open question 4). |
| `Binding<CGColor>` overload | (same `value` string) | SwiftUI also has `CGColor` overloads; on web there is one colour representation — collapse to the hex string. Inference. |
| `supportsOpacity: Bool = true` | `supportsOpacity?: boolean` (default `true`) | Default `true` confirmed by render: the "Stroke" well (opacity param omitted) opens a sheet **with** the OPACITY row (`with-label--sheet-*.png`). Gates the alpha channel + the sheet OPACITY row. |
| `.labelsHidden()` | `labelsHidden?: boolean` (or `hideLabel`) | Well-only, no visible text; the accessible name is still required (see Accessibility + Open question 3). |
| `.disabled(true)` | `disabled?: boolean` | Suppresses opening. Visual treatment is an open question (2). |
| `.font(_:)` / `.foregroundStyle(_:)` on the label | `labelProps?: Pick<TextProps, …>` | Per-instance typography override forwarded to the internal `Text` label; token-backed axes only (ADR-0028). Applies to string labels only. |
| — (no SwiftUI counterpart; UIKit owns sheet presentation) | `open?: boolean` + `defaultOpen?: boolean` (default `false`) + `onOpenChange?(open)` | The picker surface's presentation triad, if v1 ships an in-DOM picker surface. See Open question 5 — v1 may instead delegate to the native `<input type="color">` and expose no `open` axis. |
| `.controlSize(_:)` | — | No size axis in v1. |
| `.tint(_:)` | — | No tint axis; the rainbow rim is fixed system chrome, theme-invariant. |

Controlled-triad split: `selection: Binding<Color>` → `value` (controlled) +
`defaultValue` (uncontrolled seed) + `onChange(next)`; standard React precedence
(ADR-0015). This is a value control, not boolean, so it uses the `value`/
`defaultValue` pair (not `checked`).

## Colour / material

- **Closed well (trigger):** a circular swatch — a **conic rainbow rim** (~2pt,
  full-hue sweep) around a solid disc filled with the current `value`. The rim
  is fixed system chrome: it renders **identically in light and dark**
  (`light/overview.png` vs `dark/overview.png`), so it is a component-owned
  gradient, not a themable token and not `--lq-color-accent`. Do not tint it.
  The centre disc is the only theme-variant part (it is the selected colour).
- **Row / card surround:** the DemoSection card is the demo scaffold's surface,
  not the component's — the component itself is just label + well. In light,
  black label text on a white card; in dark, white label text on near-black
  card. Label colour = primary label token, resolved by the `Text` primitive
  (`color="inherit"`), not hardcoded (ADR-0028, ADR-0019).
- **Picker surface (if built in-DOM):** the iOS sheet is **frosted Liquid
  Glass** — the diagonal background stripe bleeds faintly through its rounded
  top corners in every `*-sheet-*.png`, both themes. If v1 renders its own
  surface it fixes `material: "frosted"` internally (ADR-0016/0023 — a control
  owns its material; no `material`/`perf` prop), mirroring Picker's popover and
  DatePicker's card. The sheet's inner segmented control ("Grid/Spectrum/
  Sliders") uses a `clear`/`regular` pill indicator over the frosted panel.
- **Sheet internals** (render-cited, for reference only — see Open question 5 on
  whether any of this is in scope): eyedropper glyph (leading) + "X" dismiss
  (trailing); Grid = 12×9 hue×luminance swatch grid with a grayscale top row
  (`with-label--sheet-grid.png`); Spectrum = 2D hue/lightness field + white-ringed
  puck (`with-label--sheet-spectrum.png`, dark puck gains a thin dark counter-ring
  for contrast in `dark/`); Sliders = RED/GREEN/BLUE gradient tracks +
  0–255 numeric fields + "sRGB Hex Color #" editable field
  (`with-label--sheet-sliders.png`); OPACITY row = checkerboard→opaque track + %
  field; bottom = current-selection swatch + preset circles (black/blue/green/
  yellow/red) + "+" add button.

## Interaction + motion

- **Hit target:** on iOS the tappable area is the **well glyph only** — tapping
  the label-text region of the row does nothing (empirically confirmed: an
  a11y-frame-center tap on "Stroke" landed on the label and did not open; only a
  raw coordinate tap on the swatch opened the sheet). See Open question 1 on
  whether web should match (swatch-only) or widen to the full row.
- **Open:** tap well → picker surface appears. On the simulator the sheet is a
  bottom-anchored partial-height card (not full-screen); presentation captured
  only as settled before/after (`overview.png` → `with-label--sheet-grid.png`),
  no intermediate frame — no measurable duration from this capture.
- **Tab switch** (Grid⇄Spectrum⇄Sliders): the white/gray segment pill slides
  under the tapped label; canvas swaps. Settled end-states only
  (`…-grid.png`→`…-spectrum.png`→`…-sliders.png`), no cross-fade captured.
- **Dismiss:** tapping "X" returns to the row list with no residual overlay
  (`describe` confirmed the original tree restored).
- **Drag interactions** (spectrum puck, RGB thumbs, opacity thumb) were **not**
  captured live (would mutate shared `@State`) — no drag-follow motion frames
  exist. See Open question 6.
- **Reduced motion:** not tested (simulator not put in reduce-motion). Any
  `prefers-reduced-motion` handling is a web-platform addition, not a captured
  SwiftUI fact; the standard library posture (suppress non-essential transitions)
  applies by inference.

All duration/easing values are therefore **unknown from this capture** — do not
invent pixel or ms values; defer to library motion tokens.

## Accessibility

- **Role / element:** the closed well is exposed on iOS as `Button` with a value
  (`describe`: `Button "Stroke" val=azure`). The natural web mapping if
  delegating to the platform control is `<input type="color">` (implicit ARIA
  role, native picker, native keyboard); if a custom trigger is built it is a
  `button` with `aria-haspopup` and an accessible name. Decide with Open
  question 5.
- **Accessible name:** the `titleKey` / custom-label text. With
  `.labelsHidden()` the visible text is gone but the name must persist — require
  `aria-label`/`aria-labelledby` (or a visually-hidden label). Never ship a
  nameless well.
- **Accessible value:** SwiftUI reports the **nearest named system colour**, not
  a hex string — the a11y tree shows `val=azure` / `val=red` / `val=green`, not
  `#0088FF`. Whether the React control should mirror this via `aria-valuetext`
  (a nontrivial colour→name lookup) is unconfirmed against HIG — Open question 4.
- **Keyboard:** if `<input type="color">`, keyboard is browser-native (Enter/
  Space opens the OS picker; the field is tabbable). If custom: `Tab` to focus,
  `Enter`/`Space` to open, `Escape` to close, focus returns to the trigger on
  close. Disabled removes it from tab order (`aria-disabled` + no focus).
- **Focus order:** label (if it is a `<label for>`, focus lands on the
  associated well) → well/trigger. Single focus stop for the closed control.
- **Colour-only signalling:** the well communicates state purely by colour;
  ADR-0019 forbids colour as the sole information channel, so any error/disabled
  signalling needs a non-colour cue (ties into Open question 2).

HIG design-intent citations could not be machine-fetched this pass (JS-rendered
Color Wells page); the a11y expectations above are SwiftUI-render-cited + web
convention, and any HIG-specific requirement should be confirmed by the
doc-fetcher.

## Controlled / uncontrolled

Value-bearing control → `## Interaction` must declare `controlled: yes`
(ADR-0015), which turns on the `controlled_props` checker requiring all three of:

- `value?: string` — controlled current colour, a hex string.
- `defaultValue?: string` — uncontrolled seed (suggest a sensible default, e.g.
  the accent colour or `#000000`; confirm in spec).
- `onChange(next: string): void` — fires on every commit.

Uncontrolled is the default render path; passing `value` switches to controlled.
The colour serialisation format is the one real design decision here: `#RRGGBB`
when `supportsOpacity` is false, `#RRGGBBAA` (8-digit) when true — chosen so the
alpha channel round-trips through the same string prop. (`<input type="color">`
natively only accepts `#RRGGBB` and strips alpha — this is the crux of Open
question 5: native delegation is simplest but cannot represent opacity, which is
the demo screen's headline feature.)

If a presentation surface is built, its open/close is a **separate** triad
(`open`/`defaultOpen`/`onOpenChange`), not the value triad — mirror Picker's
menu-presentation split.

## Proposed StorySections (against the sanctioned VOCAB)

The demo's four sections do not map 1:1 onto `STORY_SECTION_VOCAB`
(`scripts/checks/story_sections.py`); available entries with no "Default"/
"Options"/"Custom Label". Best fit — confirm in `/plan-spec`:

- "With label" (default labeled well) → **`Palette`** or **`Labelled row`**.
- "Opacity" (supportsOpacity true/false) → **`States`** or **`Content`** (there
  is no "Options" in vocab).
- "Hidden label & states" (`labelsHidden` + `disabled`) → **`States`** (but this
  bundles a label-presentation variant with a real state — Open question 3).
- "Custom label" → **`Content`**.

## Open questions for the human

1. **Hit-target width.** iOS makes only the swatch glyph tappable, not the label
   row (empirically confirmed). Match iOS exactly (swatch-only) or widen the web
   click target to the whole row for mouse/touch ergonomics? A fidelity-vs-usability
   call.
2. **Disabled visual treatment.** SwiftUI's `.disabled(true)` shows **no
   dimming** — the disabled well is pixel-identical to an enabled one and only
   differs in being non-interactive (`overview.png`, both themes). This cuts
   against the library's usual disabled-dimming convention and against ADR-0019
   (colour-only is not a sufficient signal). Mirror iOS exactly, or add a
   library-standard dimmed/greyed disabled treatment (a deliberate fidelity gap)?
3. **`labelsHidden` vs `disabled` — one concern or two?** The "Hidden label &
   states" demo section conflates a label-presentation variant (`labelsHidden`)
   with a genuine interactive state (`disabled`). Confirm these split into two
   independent props (`labelsHidden`/`hideLabel` vs `disabled`) rather than one
   bucket.
4. **Accessible value = nearest named colour.** SwiftUI reports `val=azure`/
   `red`/`green`, not hex. Should React mirror this via `aria-valuetext` with a
   colour→name lookup, or is a hex/`aria-label` name sufficient for parity?
   Unconfirmed against HIG — doc-fetcher should weigh in.
5. **Native `<input type="color">` vs custom surface.** Native delegation gives
   free a11y + keyboard + OS picker but **cannot represent opacity** (strips
   alpha to `#RRGGBB`) — and opacity is the demo screen's headline feature
   ("Opacity support, label variants and states"). Building a custom
   frosted-glass picker surface (Grid/Spectrum/Sliders + OPACITY) is a large
   scope. Decide v1 scope: (a) native well, no in-DOM picker, `supportsOpacity`
   effectively cosmetic/deferred; (b) native well + a thin custom opacity affordance;
   (c) full custom glass sheet. This gates most of the render/motion/material
   detail above.
6. **Drag-follow motion.** Spectrum-puck / RGB-thumb / opacity-thumb drag motion
   was not captured (would mutate shared `@State`). If v1 builds those surfaces,
   a follow-up capture pass with `swipe` on the sheet canvas is needed for exact
   drag behaviour; deferred here.
7. **Colour serialisation format.** Confirm `value` is a hex string and the
   `#RRGGBB` vs `#RRGGBBAA` (opacity-on) convention above — versus an
   `{ r,g,b,a }` object or a CSS colour string. Affects the whole controlled
   contract.
8. **Default `value`/`defaultValue` seed.** No default colour is dictated by the
   demo (`@State = .blue`); pick the library default (`#000000`, accent, or a
   required prop).
