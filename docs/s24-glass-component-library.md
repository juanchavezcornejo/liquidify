§24

## Liquid Glass component library · the v2 charter.

The project's second era. Era one built a glass *engine* (the four-layer renderer of
§04) and one component (Button). Era two makes Liquidify a **distributable React
component library** — Button, Switch, Checkbox, Slider, Panel, Dialog, … — whose
identity is Apple's Liquid Glass material, shipped on npm and meant for adoption at
MUI / shadcn / Radix scale. This chapter is the canonical statement of that direction:
the engine model, the public API, the accessibility and performance contracts, the
component strategy, and the phased path. Where it changes a decision locked in an
earlier section, §24.2 records the amendment trail (§22 protocol applies).

> HeuristicBible · why this chapter exists — A component library lives or dies on four
> boring things — accessibility, performance, SSR/RSC, and DX — and one exciting thing,
> a distinctive look. Liquidify already owns the exciting thing. §24 is mostly about not
> losing on the boring four while keeping it.

---

### 24.1 Mandate, comparators, non-goals

**Mandate.** Ship an opinionated, accessible, themable React component library whose
every surface is Liquid Glass by default, usable by millions, installable from npm.

**Comparators and what earns adoption.**

| Library | Wins on | Loses on |
| --- | --- | --- |
| MUI | breadth, maturity, theming, codemods | generic look; historic RSC/CSS-in-JS pain |
| shadcn/ui | DX, ownership, Tailwind, RSC-friendly | no central updates; lacks advanced widgets |
| Radix / React Aria | accessibility, composition | unstyled; you bring the look |

Liquidify's wedge is the **look** (none of the above has a strong opinionated material).
The bet: pair the distinctive glass identity with first-class a11y, perf, RSC, and DX.

**Non-goals (v2).** Native mobile; a charting/DataGrid suite; a visual theme builder;
runtime CSS-in-JS; framework bindings beyond React (kept *possible*, not *built* —
§24.12). Cross-browser backdrop *warp* is explicitly out of scope (§24.3).

---

### 24.2 Locked decisions and the amendment trail

Decisions taken for era two. Several **supersede** earlier locked items; those require
an ADR amendment under §22 before the change **merges** (the order is reconciled with
§24.14 below: the gate lands first, the ADR before merge — not before code).

| # | Decision | Supersedes / amends |
| --- | --- | --- |
| D1 | **No capture, ever.** The engine never snapshots/rasterizes the page behind the glass. | — (new principle) |
| D2 | **CSS/SVG only — WebGL (L4) dropped.** | §04 four-layer (L4 row); ADR-0006 fidelity; ADR-0010 WebGL coverage carve-out |
| D3 | **Glass is obligatory** — identity, on by default; solid is the a11y/perf fallback. | ADR-0004 (styling intent) extended |
| D4 | **Roll-your-own components, Radix-style** (compound + `asChild` + `<Theme>`). | §06 API design (polymorphism: add `asChild`) |
| D5 | **Pure npm distribution** (`@liquidify/react`). | §20 out-of-scope (distribution) |
| D6 | **`material` scale = `frosted · regular · clear`.** | replaces `regular · interactive · clear` (ADR-0006/0007) |
| D7 | **Three providers: `<Theme>` · `<Material>` · `<Backdrop>`.** | §05 `PlatformProvider` model re-framed |

> Rule — Amendment before *merge* (after the gate exists). D2, D6, and the §05/§06
> changes touch *locked* ADRs. This chapter once said "amendment before *code*"; §24.14
> sets the real order — **enforcement-first**: the deterministic checker lands first, in
> the same PR as the refactor it guards (checks scan changed files only, so a new ban-check
> never retroactively reds untouched legacy). The amending ADR (or supersession note) is
> still authoritative under §22 and must merge **before** the change does — it records the
> *why* after the gate exists, not before the work starts. So the order is **gate → code →
> ADR-before-merge**, not ADR-before-code. The pre-commit stack treats the ADR as the
> authority, not this chapter. §24 is the narrative; the ADR is the lock.

---

### 24.3 The engine model · v2

Era one's §04 renderer had four layers, the fourth (L4) a WebGL DOM-to-texture pass for
a cinematic tier. Era two **removes L4** and everything that implied capturing the
backdrop. The reasoning is forced by D1:

> The only way to refract *arbitrary live DOM* with **no capture** is CSS
> `backdrop-filter` — the browser samples whatever is painted behind the element, every
> frame, for free. WebGL cannot read that backdrop without capturing it. So WebGL buys
> nothing under D1, and the engine collapses to a CSS/SVG floor.

**Revised layer model.**

| # | Layer | Tech | SSR | Note |
| --- | --- | --- | --- | --- |
| L1 | Refraction | SVG `<filter>` · structured lens map → `feDisplacementMap` | yes | The warp. Chrome only (see below). |
| L2 | Blur & saturation | CSS `backdrop-filter: blur() saturate()` | yes | Material frost, token-driven. |
| L3 | Tint, specular, surface light | CSS gradients · inset shadows · masked `::after` ring | yes | Edge highlight; pointer-tracking sheen. |

There is no L4. The backdrop is **live arbitrary DOM**, never captured.

**Per-browser truth (the explicit trade).**

| Engine | Backdrop warp (L1) | Frost (L2) | Surface light (L3) |
| --- | --- | --- | --- |
| Chrome / Blink | ✅ animated SVG displacement = fluid warp | ✅ | ✅ |
| Safari / Firefox | ❌ `url()` in `backdrop-filter` no-ops | ✅ | ✅ animated |

Safari/FF deliver a "liquid light" feel (frost + a moving highlight) but **no backdrop
warp**. This is accepted, not a bug. Recovering cross-browser warp would require
reversing D1 (capture) and reintroducing WebGL.

> Rule — One filter graph. The shared SVG `<filter>` set is mounted once per document
> (auto-mounted by the first glass surface, or by `<Material>` if present). Surfaces
> reference it by id through `data-*` selectors; never inline a filter per surface.

---

### 24.4 Public API · the three providers

Three orthogonal, nestable context providers plus one per-component prop. **Zero-config
is the contract**: every provider has a default and the filter host auto-mounts, so a
bare `<Button/>` renders correctly with no provider at all. Providers exist only to set
a scoped default; an explicit prop on a component always wins
(`prop ?? context ?? default` — the chain already in `useGlass.ts`).

```tsx
<Theme type="light">              {/* scheme:   light · dark · system   — default light   */}
  <Material default="regular">    {/* material: frosted · regular · clear — default regular */}
    <Backdrop type="low">         {/* perf:     static · low · high     — default low      */}
      <Button material="clear" /> {/* per-element override */}
    </Backdrop>
  </Material>
</Theme>
```

**Signatures.**

```ts
// @liquidify/react
type Scheme = "light" | "dark" | "system"
interface ThemeProps { type?: Scheme; children: ReactNode }          // default "light"

// @liquidify/glass
type Material = "frosted" | "regular" | "clear"
interface MaterialProps { default?: Material; children: ReactNode }  // default "regular"; mounts filter host

type Backdrop = "static" | "low" | "high"
interface BackdropProps { type?: Backdrop; children: ReactNode }     // default "low"

// every glass component
interface GlassOwnProps {
  material?: Material        // per-element override of <Material default>
  asChild?: boolean         // Radix-style Slot composition (D4)
  // + component-specific: size, variant, disabled, …
}
```

**Prop-name note.** `type` is reused on `<Theme>` (scheme) and `<Backdrop>` (volatility)
— consistent across providers, each scoped to its component. The provider's default-
material prop is `default` (not `material`) so `<Material material=…>` never stutters.

> Rule — Providers set defaults; they do not render the backdrop. `<Backdrop>` is a
> performance scope, **not** a background element. There is no `<Backdrop src=…>`. Docs
> must state this prominently or users will misread it.

---

### 24.5 The `material` scale

Accessibility-graded glass clarity. The single visual axis a consumer chooses.

| value | render | role |
| --- | --- | --- |
| `frosted` | heavy blur, high contrast, most readable | the accessible tier |
| `regular` | standard liquid glass | **default** |
| `clear` | transparent + refractive, least readable | the showpiece |

Set the app default via `<Material default>`, override per element via `material`.

**Automatic accessibility fallbacks** layer on top of the *authored* value — the
component never has to opt in:

| Condition | Effective material |
| --- | --- |
| `prefers-reduced-transparency` / `prefers-contrast: more` | demote to `frosted` |
| `forced-colors: active` | plain **solid** surface (system palette) |
| no `backdrop-filter` support | plain **solid** surface |
| `prefers-reduced-motion` | freeze any animation to the static frame |

The "solid" surface is unnamed (not a `material` value) — it is the irreducible
accessible floor, driven by the media queries already present in `glass.css`.

**Migration.** The era-one scale was `regular · interactive · clear`. `interactive` is
removed (its only delta was live pointer specular, now a cross-cutting surface-light
behavior, §24.10); `frosted` is added as the accessible tier. This is a breaking change
(v1, no back-compat) — Button, tokens, and tests change together.

---

### 24.6 The `<Backdrop>` performance model

`<Backdrop type>` declares **how volatile the backdrop is**; the engine derives the
render strategy from that declaration (the dev decides — the engine never inspects or
guesses what is behind the glass, per D1).

| `type` | meaning | render mode |
| --- | --- | --- |
| `static` | backdrop will not change | paint once; **no animation loop** |
| `low` | changes a little | redraw on lens/interaction change; throttled — **default** |
| `high` | changes every frame (video / live content) | continuous loop |

Three internal render modes follow from `type` × whether the surface light is animating:

| mode | backdrop | lens / light | per-frame work |
| --- | --- | --- | --- |
| idle | static | static | render once, then stop |
| light-only | static | animating | redraw; reuse the cached filter |
| live | dynamic | any | redraw every frame |

`<Backdrop>` is **nestable**: wrap a video hero in `<Backdrop type="high">` and leave the
rest of the page at the `low` default. Component-level perf override is permitted but the
idiomatic surface is the region wrapper.

> HeuristicBible · the volatility knob — `<Backdrop>` is the answer to "does the
> background move?" The dev knows; the engine must not try to find out. Declaring
> `static` is how a page with fifty glass cards over a fixed wallpaper stays cheap.

---

### 24.7 Accessibility contract

A11y is the make-or-break for adoption at scale; obligatory glass makes it harder, so it
is a first-class contract, not a polish pass.

- **Solid fallback is first-class** (§24.5 table) — the non-glass render must look
  intentional, not degraded. It carries full token-driven color and contrast.
- **Contrast floor.** Content sits as real DOM above the material and must meet WCAG AA;
  the `--lq-color-contrast-floor` token and the tint ceiling guarantee text legibility
  even at `clear`. Translucent fills never drop below the floor.
- **Content stays DOM.** Labels, values, focus rings — never rasterized; the material
  only ever affects the backdrop and the surface, never the content layer.
- **Roll-your-own widgets owe WAI-ARIA** (D4): keyboard operability, focus management,
  ARIA roles/states, RTL, screen-reader semantics. This is the long pole (§24.11).
- **Motion.** `prefers-reduced-motion` freezes the surface light and the Chrome warp to
  a static frame.

> Rule — axe + contrast gate merges. Every component ships automated axe and contrast
> tests alongside its unit/visual tests (§12). A component that fails them does not merge,
> glass or not.

---

### 24.8 Performance governor

`backdrop-filter` is among the most expensive CSS effects: cost scales with blurred area
× radius, and stacked layers multiply it (a worst-case stack ≈ 200ms/frame over a 1080p
region on mid GPUs; shadcn carries an open issue on exactly this). Because glass is
obligatory (D3), the mitigations below are **mandatory**, not optional.

- **Region budgeting** via `<Backdrop type>` — `static` runs no loop; `low` throttles.
- **Auto-downgrade** when any of these hold: `prefers-reduced-motion`,
  `prefers-reduced-transparency`, `save-data`, low `navigator.deviceMemory`, or too many
  live glass surfaces in view. Downgrade path: animated → static → frosted → solid.
- **One shared filter graph** (§24.3); **capped blur radius**; **no stacked blur layers**.
- **`content-visibility`** on off-screen glass regions where layout allows.

> HeuristicBible · the perf cliff is the product risk. A glass library that janks at 50
> instances is a demo, not a library. The governor is what makes "obligatory glass"
> survivable on a real page.

---

### 24.9 Shapes

Surfaces are not only rounded rectangles. The shape system stays open to arbitrary forms
while keeping the common cases cheap.

- **Common shapes** — rounded-rect, pill, circle, squircle — via `border-radius` +
  `clip-path`, parameterised, analytic, no extra cost.
- **The lens follows the shape (Chrome).** The SVG displacement map is *shape-parametric*
  rather than a fixed rectangular ramp; it is generated (CPU) from a signed-distance
  description of the shape and emitted as a data-URI. The currently-inert
  `--lq-glass-corner-radius` (measured in `GlassPrimitive.tsx`) is wired so the lens and
  specular taper to the real radius.
- **Arbitrary shapes** — kept open via `clip-path` + a generated displacement map from a
  rasterized mask/SDF. This is the escape hatch (logos, glyphs); cost is paid only when
  used.
- **Everywhere** — clip + frost + surface light follow the shape; backdrop *warp* follows
  it only in Chrome (per §24.3).

A new `@liquidify/glass/src/shape/` module owns the SDF→SVG-map + mask generation. The
SDF is a *generator input*, never a GPU shader (D2).

---

### 24.10 Animation and fluid behavior

The "liquid" in Liquid Glass is motion. Two independent, reduced-motion-gated tracks:

- **Backdrop warp (Chrome only).** Animate the SVG displacement (SMIL `<animate>` on the
  filter, or rAF-updating the lens-map data-URI / displacement scale) so straight lines
  behind the glass bow and flow. The browser re-samples the live backdrop each frame — no
  capture (D1).
- **Surface light (all browsers).** Tint / specular / sheen animated on the glass surface
  itself, position driven by `--lq-glass-light-x/y` fed from `useGlassLight` + the
  `@liquidify/motion` spring/scheduler/sensor stack (already built). Pointer- and
  tilt-tracking highlights work in Safari/FF even without warp.

`prefers-reduced-motion` collapses both to the static frame. There is no WebGL
water/expand pass (D2); fluid morphs are SVG-displacement (Chrome) + surface-light
(everywhere).

---

### 24.11 Component architecture

- **Single element per surface** (ADR-0007). `useGlass()` returns props for one node;
  components consume it directly. The `.lq-glass` class + `--lq-glass-*` custom
  properties carry the look (ADR-0004); tokens only (ADR-0003).
- **Radix-style composition** (D4): compound parts (`Dialog.Root` / `Trigger` / `Content`)
  and `asChild`/Slot so a component can merge onto a consumer element or another library's.
- **Shared prop vocabulary** across the catalog: `material`, `size`, `variant`, `disabled`,
  `asChild`; controlled/uncontrolled pairs; ref forwarding; form integration
  (`name`/`value`, React Hook Form compatible).
- **Behavior is rolled in-house** (D4) — no Radix/React-Aria dependency — which makes
  accessibility the principal cost and dictates sequencing.

**Catalog and sequencing.** Roll-your-own a11y is tractable for some widgets and a
multi-quarter effort for others. Build the tractable tier first as the pattern template.

| Tier | Components | a11y difficulty |
| --- | --- | --- |
| Flagship (first) | Button, Switch, Checkbox, Radio, Panel/Card, Slider | low–moderate |
| Forms | Input, Textarea, Select (native), Field, Label | moderate |
| Overlays (defer / budget) | Dialog, Popover, Menu, Tooltip, Combobox, DatePicker | high (focus trap, typeahead, RTL) |

> HeuristicBible · depth before breadth. Four flagship components done to MUI-grade
> (a11y + glass + RSC + docs) earn more adoption than twenty half-built ones earn bug
> reports. Revisit a focused primitive for the high-difficulty overlay tier if in-house
> cost proves prohibitive.

---

### 24.12 Packaging, distribution, DX

**Monorepo packages.**

| package | role |
| --- | --- |
| `@liquidify/tokens` | design tokens → CSS variables (scheme, color, radius, shadow, material) |
| `@liquidify/glass` | engine: `<Material>`, `<Backdrop>`, `useGlass`, `glass.css`, SVG filters, `shape/` |
| `@liquidify/motion` | framework-neutral spring / scheduler / sensors (surface light, pointer/tilt) |
| `@liquidify/react` | components + `<Theme>`, built on the engine |

**Distribution = pure npm** (D5): install `@liquidify/react`, import components.
- Strict tree-shaking + per-component bundle budgets; preserve `"use client"` through the
  build (tsup/rollup); ship types + source maps.
- **RSC/SSR**: the static floor renders on the server; JS enhancements (filter-host
  election, motion, corner-radius measurement) hydrate with no mismatch (the host
  election is already SSR-consistent). CSS-variable theming (no runtime CSS-in-JS) keeps
  it RSC-safe.
- **Theming** = a documented token contract + `<Theme>` + the className / CSS-var
  override seam (ADR-0004). Ship a Tailwind preset (tokens are Tailwind-neutral); do not
  depend on Tailwind.
- **Codemods** on every breaking change (enterprise trust). Versioned semver.
- **DX surface**: docs site, Storybook (the existing playground), a live theme playground,
  StackBlitz/CodeSandbox templates. The glass identity is the marketing edge — lead with
  it, back it with the boring four.

> Rule — keep the engine framework-neutral. Glass logic stays in CSS + `data-*` + small
> hooks (motion already is). React is a thin binding. Vue/Svelte/Solid bindings remain
> *possible* (not built, §24.1) only if React specifics never leak into `@liquidify/glass`.

---

### 24.13 Keep · Cut · Build (file-level map)

**Keep.** Token pipeline + codegen; the `.lq-glass` `backdrop-filter` model
(`glass.css`); `useGlass` contract + override chain; `@liquidify/motion` + `useGlassLight`;
the `l1-svg-filter` lens-map generator; the `::after` mask-ring technique.

**Cut (v1, no back-compat — delete, don't deprecate).**
- `packages/@liquidify/glass/src/layers/l4/**` (L4Canvas, shaders).
- The cinematic tier flag; `detectCapabilities` WebGL probe in `useGlass`.
- All capture notions; prune cinematic/WebGL exports from `index.ts`.
- ADR-0010 (WebGL coverage carve-out) retired via amendment.

**Build.**

| Area | Change | Touch points |
| --- | --- | --- |
| `<Material>` | rename/extend `GlassRoot`; global `default` material; mounts/auto-mounts filter host | `GlassRoot.tsx` → `Material.tsx`, `index.ts` |
| `<Backdrop>` | new perf/volatility scope; `type` = `static\|low\|high`, default `low`; replaces `perf` context | new file; `useGlass.ts`, `GlassPrimitive.tsx` |
| `<Theme>` | new scheme provider; `type` = `light\|dark\|system`, default `light` | `@liquidify/react` |
| `material` scale | `frosted\|regular\|clear` (drop `interactive`, add `frosted`) | `l1-svg-filter.tsx`, `glass.css`, material tokens, `button.tsx` |
| shapes | shape-parametric lens map + `clip-path`; wire `--lq-glass-corner-radius` | `l1-svg-filter.tsx`, `glass.css`, `GlassPrimitive.tsx`, new `shape/` |
| animation | animated displacement (Chrome) + surface light (all); reintroduce `--lq-glass-light-x/y` | `glass.css`, `l3-gradient.tsx`, `useGlassLight.ts` |
| perf governor | auto-downgrade hook reading the §24.8 media queries | new util in `@liquidify/glass` |
| a11y fallbacks | reduced-transparency → frosted; forced-colors / no-backdrop → solid | `glass.css` |

---

### 24.14 Roadmap (P0 → P4)

TDD throughout (tests fail first; never edit a test to fit code — §12). One component /
one PR per session. Active sprint state lives in Notion (§15), keyed `LQ-XXX`; this is the
sequence, not the board.

#### Delivery order — enforcement-first

Per CLAUDE.md ("when something feels enforceable, it probably already is") the charter
is landed **deterministic regression scripts → tests → ADRs**, not ADR-first. The hooks
are the authority; the ADR records *why* after the gate exists. This is sound against
the stack because checks scan **changed files only** (`scripts/checks/_base.py` →
`_changed_files`): a ban-check added now does **not** retroactively red untouched legacy —
it fires at *touch-time*, so each ban-check lands in the **same PR** as the refactor that
removes the banned symbol. New checkers auto-register (`pkgutil` walk +
`__init_subclass__`); each ships a paired `scripts/test_<name>.py`, satisfying
`tdd_ordering` (§15) the same way components ship test-first.

> Heuristic · enforcement before prose — If a charter decision (D1–D7) can be expressed
> as a file-scanning rule, write the checker before the ADR. The ADR cites the checker;
> the checker cites the LQ-id (mirror `scripts/checks/no_raster.py`).

**Priority 1 — new deterministic regression scripts.** Each is `scripts/checks/<name>.py`
+ `scripts/test_<name>.py`, mirroring the `Checker` pattern (set `name`/`stages`/
`severity`; `run()` → `CheckReport` over `self._changed_files`).

| # | check | stage | enforces | rule (deterministic) | real target today |
| --- | --- | --- | --- | --- | --- |
| 1 | `no_capture` | pre-commit | D1 | ban backdrop-capture APIs under `packages/*/src/**` | `getDisplayMedia`, `html2canvas`, `toDataURL`, `captureStream`, `OffscreenCanvas`, `getContext("2d")` — **0 today (preventive)** |
| 2 | `engine_css_svg_only` | pre-commit | D2 | ban WebGL/GLSL/3d-canvas + `layers/l4/**` path | `WebGL`, `getContext("webgl"\|"experimental-webgl")`, `*.glsl`, `layers/l4/` |
| 3 | `no_cinematic_tier` | pre-commit | D2 | ban dropped tier vocabulary | `cinematic`, `tier-negotiation`, `data-tier`, `detectCapabilities` |
| 4 | `material_scale` | pre-commit | D6 | material enum ⊆ `{frosted, regular, clear}` | ban `interactive` in `data-glass-material` selectors, `material-tokens.generated.*`, `MaterialName` union |
| 5 | `glass_required` | pre-commit | D3 | every component consumes the engine | `react/src/components/*/<Name>.tsx` imports `useGlass` **or** applies `lq-glass` |
| 6 | `provider_surface` | pre-commit | D7 | only the 3 providers may be exported | ban `GlassRoot`/`PlatformProvider` exports; allow `Theme`/`Material`/`Backdrop` |
| 7 | `use_client_preserved` | pre-commit | D5 | client components stamped for RSC | a file using `useState/useEffect/useGlass` starts with `"use client"` |
| 8 | `package_export_map` | pre-push | D5 | npm distribution shape | each `package.json`: `exports` map + `sideEffects:false` + `types` |
| 9 | `backdrop_prop_guard` | pre-commit | API | `<Backdrop>` is a perf scope, not a bg renderer | ban `src=`/`source=` on `<Backdrop>`; require `type` |

Migration pairing — which refactor each ban-check forces at touch-time:

| check | lands with refactor |
| --- | --- |
| 2, 3 | delete `layers/l4/**`, `tier-negotiation*`, `detectCapabilities`; strip `cinematic`/`data-tier` from `glass.css` / `GlassPrimitive` / `types` / `index` |
| 4 | `interactive` → `frosted` in glass.css selectors, material-tokens codegen, `button.tsx`, types |
| 6 | rename `GlassRoot` → `Material`; add `Theme`/`Backdrop`; prune `index.ts` (`PlatformProvider` already 0 files) |
| 1, 7, 8, 9 | preventive — green on legacy, gate future code |

**Priority 2 — new behavioral tests** (fail-first; distinct from each checker's
`test_<name>.py`):

| # | test | pkg / kind | asserts | D# |
| --- | --- | --- | --- | --- |
| 1 | `providers.test` | glass + react · unit | `Theme`/`Material`/`Backdrop` context; `prop ?? context ?? default` chain | D7 |
| 2 | `material-fallback.test` | glass · unit | reduced-transparency → `frosted`; forced-colors / no-`backdrop-filter` → solid; reduced-motion → freeze | D6 |
| 3 | `backdrop-rendermode.test` | glass · unit | `static` → no rAF; `low` → throttled; `high` → continuous loop | D2 |
| 4 | `zero-config.test` | glass · unit | bare `<Button/>` auto-mounts the shared SVG filter host exactly once | D7 |
| 5 | `aschild.test` | react · unit | `asChild`/Slot merges props + forwards ref, per component | D4 |
| 6 | `shape-lens.test` | glass · unit | circle/pill/squircle map + `clip-path`; wires `--lq-glass-corner-radius` | shapes |
| 7 | `perf-governor.test` | glass · unit | downgrade on `save-data` / low `deviceMemory` / reduced-* | perf |
| 8 | `glass-safari-fallback.e2e` | playground · webkit | Safari `url()` no-ops → frost + animated surface light, **no warp** | D2 |
| 9 | `glass-chrome-warp.e2e` | playground · chromium | Chrome animated SVG displacement warps a live backdrop | D2 |
| 10 | `a11y-per-component.e2e` | react | axe clean + keyboard/focus/ARIA per component | D4 |

**Priority 3 — ADRs** (record the *why*, last; §22 protocol). Each new check cites its
ADR id in its module docstring:

| ADR | action | supersedes | decision |
| --- | --- | --- | --- |
| 0010 webgl-coverage-carveout | **retire** | §04 | WebGL dropped → carve-out moot (D2) |
| 0006 glass-engine-fidelity | amend | §04 | fidelity ceiling is CSS/SVG-only; no capture (D1/D2) |
| 0007 glass-surface-contract | amend | — | single element stands; providers add context only (D7) |
| 0004 glass-engine-styling | amend | — | reaffirm data-attr + token cascade for the new scales |
| 0011 css-svg-no-capture | **new** | §04 | D1 + D2, enforced by `no_capture` / `engine_css_svg_only` |
| 0012 material-a11y-scale | **new** | — | `frosted · regular · clear` + auto-fallbacks (D6) |
| 0013 provider-surface | **new** | §05, §06 | `Theme`/`Material`/`Backdrop` + `asChild` (D4/D7) |
| §04 / §05 / §06 | doc supersede banner | — | inline "superseded by §24" note (index masthead already points here) |

#### Phase sequence

| Phase | Deliverable | Exit criteria |
| --- | --- | --- |
| **P0** Engine refactor + providers | Cut L4/WebGL/capture; `<Material>` / `<Backdrop>` / `<Theme>`; `material` scale; zero-config + auto-mount; a11y auto-fallbacks; Button on the new API | glass tests green (L4 removed); no `l4/webgl/cinematic` refs; Button renders frosted/regular/clear in Chrome+Safari+FF |
| **P1** Shapes | wire `--lq-glass-corner-radius`; shape-parametric lens + `clip-path`; circle/pill/squircle; `shape/` SDF→SVG generator | shapes refract (Chrome) / clip+frost (all); generator unit-tested |
| **P2** Fluid + specular | animated surface light (all); animated displacement (Chrome warp); shape-aware mask-ring; FF gate relax; reduced-motion + perf governor | pointer-tracking light cross-browser; reduced-motion freezes; governor downgrades under each signal |
| **P3** Flagship components | Switch, Checkbox, Radio, Panel, Slider — Radix-style, full a11y, glass, RSC, docs | axe + contrast green; keyboard complete; SSR/RSC verified |
| **P4** Breadth + distribution | overlay tier (Dialog/Menu/Select/…); npm packaging, tree-shaking, codemods; docs site + Tailwind preset + templates | published packages; bundle budgets met; migration codemod ships |

---

### 24.15 Risk register

| Risk | Trigger | Mitigation |
| --- | --- | --- |
| Perf cliff under obligatory glass | many surfaces / volatile backdrops | `<Backdrop>` levels + auto-governor + shared graph + capped blur (§24.8) |
| Roll-your-own a11y for overlays | building Dialog/Combobox/etc. | flagship tier first; defer/heavily-budget the overlay tier; revisit a primitive (§24.11) |
| No Safari/FF backdrop warp | cross-browser expectation | accepted trade; frost + animated surface light parity (§24.3) |
| Solo dev vs MUI-scale breadth | scope creep | depth-first; quality > breadth early (§24.11) |
| `material` semantics break (`interactive`→`frosted`) | the rename | v1 no back-compat; update Button + tokens + tests together; codemod |
| Deleting L4 irreversible in-branch | the cut | git-recoverable; confirm no consumer imports cinematic exports first; amend ADR-0010 |
| `<Material>` ↔ Material UI brand collision | SEO / discoverability | accepted (owner decision); differentiate via docs + identity |

---

### 24.16 Verification and quality gates

- **Chrome** (Playwright `visual` + MCP screenshots), light/dark, frosted/regular/clear
  over a changing backdrop: `static` = still, `high` = fluid warp + pointer light;
  `material` override beats `<Material default>`; shapes (circle/pill) refract.
- **Safari** (`visual-webkit`) + **Firefox**: frost + animated surface light, no warp;
  baselines change only where intended.
- **A11y**: axe + contrast green; reduced-transparency → frosted; forced-colors → solid;
  per-component keyboard/focus.
- **Unit/contract**: `pnpm --filter @liquidify/glass test` and `@liquidify/react` green
  (L4 tests removed; provider + material/perf + shape contracts added, fail-first);
  coverage floors held (§12); codegen `--check` clean.
- **Hygiene**: `pnpm run check --stage pre-commit` and `--stage pre-push` EXIT 0;
  `grep -rE 'l4|cinematic|webgl|interactive|GlassRoot|PlatformProvider' packages/` shows
  no live references after the cut PRs.
- **Checker suite** (§24.14 Priority 1): each new checker is red on a crafted bad fixture
  and green on a good one, asserted by its `scripts/test_<name>.py`; `pytest scripts/` green.

---

### 24.17 Glossary (era-two terms)

| Term | Meaning |
| --- | --- |
| `<Theme type>` | scheme provider — `light · dark · system`, default `light` |
| `<Material default>` | glass-material provider + filter-host mount — default `regular` |
| `<Backdrop type>` | backdrop-volatility / perf scope — `static · low · high`, default `low` |
| `material` | per-element clarity — `frosted · regular · clear` |
| frosted / regular / clear | accessible / default / showpiece glass clarities |
| surface light | tint/specular/sheen animated on the glass surface (cross-browser) |
| backdrop warp | SVG-displacement refraction of the live backdrop (Chrome only) |
| solid | the unnamed opaque accessible fallback surface |
| render mode | idle · light-only · live — derived from `<Backdrop type>` (§24.6) |

> ¶ This chapter is the narrative of era two. The locks live in `docs/adr/` (amend per
> §22); the work lives in Notion (§15); the behavior lives in the code and its TSDoc
> (§13). If a fact here drifts from one of those three, the three win.
