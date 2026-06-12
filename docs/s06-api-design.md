§06 
## API design — SwiftUI inspiration, web idioms.
Prop names follow web conventions, not SwiftUI verbatim. The docs explicitly cross-reference SwiftUI equivalents so an Apple-first developer can map mentally without learning a new vocabulary. 

> ⚠ Extended by §24 (era two) — Two API decisions below are superseded. (1) `asChild`/Slot composition becomes the **universal** seam across the catalog (D4), not a per-component opt-in — every component where it is structurally safe gets it. (2) The `material` scale becomes **`frosted · regular · clear`** (accessible · default · showpiece, D6), replacing the `regular · thick · chrome` row in the table below. Era two also adds the three providers (`<Theme>` · `<Material>` · `<Backdrop>`, §24.4). The SwiftUI↔web mapping and the controlled/uncontrolled idiom still hold. Locked by §22 via **ADR-0012** (material-a11y-scale) and **ADR-0013** (provider-surface), both new. See §24.4–24.5.

| Web prop | SwiftUI equivalent | Notes |
| --- | --- | --- |
| variant | .buttonStyle() | String union, e.g. "prominent" | "bordered" | "plain" |
| controlSize | .controlSize() | "mini" | "small" | "regular" | "large" |
| tint | .tint() | Accepts a CSS colour or a token reference |
| role | .role() | "destructive" | "cancel" | undefined |
| material | .background(.regularMaterial) | "frosted" | "regular" | "clear" — accessible · default · showpiece (D6 · ADR-0012) |

Each component's `spec.md` contains a "SwiftUI mapping" subsection that this table generalises. The mapping is normative — implementers must keep names in sync with this document, not invent new ones. 
### Controlled vs uncontrolled 
Every component supports both. Uncontrolled is the default; `defaultValue` seeds it. Controlled requires both `value` and `onChange`. Attempting one without the other produces a development-mode warning. This is React idiom — we do not invent. 
### Refs & `asChild`
Every component accepts a `ref` that forwards to its primary DOM element. For composition (anchors, third-party trigger libraries), `asChild`/Slot is the **universal** seam across the catalog (D4 · ADR-0013) — every component where it is structurally safe forwards props + ref onto the child element. The few surfaces where Slot cannot be safe (e.g. Sheet, Slider) explicitly reject the prop with a typed compile error.
