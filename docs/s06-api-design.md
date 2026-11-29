§06 ADR-0010 ADR-0011 
## API design — providers, the material scale, and SwiftUI idioms.
Prop names follow web conventions, not SwiftUI verbatim. The docs explicitly cross-reference SwiftUI equivalents so an Apple-first developer can map mentally without learning a new vocabulary. 

| Web prop | SwiftUI equivalent | Notes |
| --- | --- | --- |
| variant | .buttonStyle() | String union, e.g. "prominent" | "bordered" | "plain" |
| controlSize | .controlSize() | "mini" | "small" | "regular" | "large" |
| tint | .tint() | Accepts a CSS colour or a token reference |
| role | .role() | "destructive" | "cancel" | undefined |
| material | .background(.regularMaterial) | "frosted" | "regular" | "clear" — accessible · default · showpiece (ADR-0010) |

Each component's `spec.md` contains a "SwiftUI mapping" subsection that this table generalises. The mapping is normative — implementers must keep names in sync with this document, not invent new ones. 

### The three providers · zero-config 
Three orthogonal, nestable context providers plus one per-component prop (ADR-0011). **Zero-config is the contract**: every provider has a default and the filter host auto-mounts, so a bare `<Button/>` renders correctly with no provider at all. Providers exist only to set a scoped default; an explicit prop on a component always wins (`prop ?? context ?? default`).

| Provider | Prop | Values · default | Role |
| --- | --- | --- | --- |
| `<Theme>` | `type` | `light · dark · system` · **light** | colour scheme — exported from `@liquidify/glass` |
| `<Material>` | `default` | `frosted · regular · clear` · **regular** | glass default · mounts the shared SVG filter host |
| `<Backdrop>` | `type` | `static · low · high` · **low** | backdrop-volatility / performance scope (§04) |

`type` is reused on `<Theme>` (scheme) and `<Backdrop>` (volatility), each scoped to its component. `<Material>`'s default-material prop is `default` (not `material`) so the tag never stutters. Providers set defaults only — they never render the backdrop; **there is no `<Backdrop src=…>`**, it is a performance scope, not a background element.

### The `material` scale 
Accessibility-graded glass clarity — the single visual axis a consumer chooses (ADR-0010).

| value | render | role |
| --- | --- | --- |
| `frosted` | heavy blur, high contrast, most readable | the accessible tier |
| `regular` | standard liquid glass | **default** |
| `clear` | transparent + refractive, least readable | the showpiece |

Set the app default via `<Material default>`, override per element via `material`. **Automatic accessibility floors** layer on top of the authored value — the component never opts in: `forced-colors: active` and no-`backdrop-filter` support render the plain **solid** surface (the unnamed, irreducible floor — not a `material` value); `prefers-reduced-motion` freezes any animation to the static frame. Increased contrast remaps the palette and gives glass an opaque readability fill; material selection, blur and refraction settings stay unchanged (ADR-0019, amended by LQ-903).
### Controlled vs uncontrolled 
Every component supports both. Uncontrolled is the default; `defaultValue` seeds it. Controlled requires both `value` and `onChange`. Attempting one without the other produces a development-mode warning. This is React idiom — we do not invent. 
### Refs & `asChild`
Every component accepts a `ref` that forwards to its primary DOM element. For composition (anchors, third-party trigger libraries), `asChild`/Slot is the **universal** seam across the catalog (ADR-0011) — every component where it is structurally safe forwards props + ref onto the child element. The few surfaces where Slot cannot be safe (e.g. Sheet, Slider) explicitly reject the prop with a typed compile error.

### Component architecture 
- **Single element per surface** (ADR-0007). `useGlass()` returns props for one node; components consume it directly. The `.lq-glass` class + `--lq-glass-*` custom properties carry the look (ADR-0004); tokens only (ADR-0003).
- **Radix-style composition**: compound parts (`Dialog.Root` / `Trigger` / `Content`) and `asChild`/Slot so a component can merge onto a consumer element or another library's.
- **Shared prop vocabulary** across the catalog: `material`, `size`, `variant`, `disabled`, `asChild`; controlled/uncontrolled pairs; ref forwarding; form integration (`name`/`value`, React Hook Form compatible).
- **Behavior is rolled in-house** — no Radix / React-Aria dependency — which makes accessibility the principal cost and dictates sequencing. Build the tractable widgets first as the pattern template: flagship (Button, Switch, Checkbox, Radio, Panel/Card, Slider), then forms, then the high-difficulty overlay tier (Dialog, Popover, Menu, Tooltip, Combobox, DatePicker — focus trap, typeahead, RTL).

### Accessibility contract 
A11y is the make-or-break for adoption at scale; obligatory glass makes it harder, so it is a first-class contract, not a polish pass.

- **Solid fallback is first-class** — the non-glass render must look intentional, not degraded; it carries full token-driven colour and contrast.
- **Contrast floor.** Content sits as real DOM above the material and must meet WCAG AA; the `--lq-color-contrast-floor` token and the tint ceiling guarantee text legibility even at `clear`. Translucent fills never drop below the floor.
- **Content stays DOM.** Labels, values, focus rings — never rasterized; the material only ever affects the backdrop and the surface, never the content layer.
- **Roll-your-own widgets owe WAI-ARIA**: keyboard operability, focus management, ARIA roles/states, RTL, screen-reader semantics (the long pole).
- **Motion.** `prefers-reduced-motion` freezes the interaction lens and the Chrome warp to a static frame.
