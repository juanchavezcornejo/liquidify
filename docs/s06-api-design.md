§06 
## API design — SwiftUI inspiration, web idioms.
Prop names follow web conventions, not SwiftUI verbatim. The docs explicitly cross-reference SwiftUI equivalents so an Apple-first developer can map mentally without learning a new vocabulary. 

| Web prop | SwiftUI equivalent | Notes |
| --- | --- | --- |
| variant | .buttonStyle() | String union, e.g. "prominent" | "bordered" | "plain" |
| controlSize | .controlSize() | "mini" | "small" | "regular" | "large" |
| tint | .tint() | Accepts a CSS colour or a token reference |
| role | .role() | "destructive" | "cancel" | undefined |
| material | .background(.regularMaterial) | "regular" | "thick" | "chrome" |

Each component's `spec.md` contains a "SwiftUI mapping" subsection that this table generalises. The mapping is normative — implementers must keep names in sync with this document, not invent new ones. 
### Controlled vs uncontrolled 
Every component supports both. Uncontrolled is the default; `defaultValue` seeds it. Controlled requires both `value` and `onChange`. Attempting one without the other produces a development-mode warning. This is React idiom — we do not invent. 
### Refs & `asChild`
Every component accepts a `ref` that forwards to its primary DOM element. For composition (anchors, third-party trigger libraries), the `asChild` pattern is supported on components where it makes structural sense — Button, Card, Toolbar item. Components for which `asChild` is not safe (Sheet, Slider) explicitly reject the prop with a typed compile error.
