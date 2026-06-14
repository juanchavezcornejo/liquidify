§05 ADR-0014 
## Platform variant — iOS only.

The engine renders one platform: **iOS**. The iOS Liquid Glass values are the single `:root` baseline; the engine does not read `data-platform` and there is no platform provider or platform prop (ADR-0014).

### The single variant 
The library renders the **iOS** Liquid Glass aesthetic. There is nothing to select — platform is not an axis a consumer chooses, infers, or overrides. The engine reads its `--lq-glass-engine-*` and material values from `:root`, emitted from `raw/ios/**` by the token codegen (§14). 

### Why iOS, and why only one 
iOS is the most vivid Liquid Glass variant per HIG and the largest Apple-aesthetic web audience. Three variants would triple the engine token matrix, the generated-CSS scoping, and the test matrix for a library whose wedge (§04) is the iOS look. One variant is the deliberate scope cut (ADR-0014); the authored macOS / iPadOS values are kept as archived token source — not deleted — so reviving a variant is a codegen + ADR change rather than a re-derivation. 

### Retained vs archived 
| Concern | State |
| --- | --- |
| iOS token sources (`raw/ios/**`) | live — the single baseline the engine consumes |
| macOS / iPadOS token sources (`raw/{macos,ipados}/**`) | archived on disk; unread; the re-open path via ADR (§22) |
| `data-platform` · `PlatformProvider` · per-platform CSS scoping · `*_BY_PLATFORM` lookups · `*TokenPlatform` types | removed (ADR-0014); banned by `no_platform_switching` |

### What the contract holds 
  * **Component API surface** — props, events, ARIA roles, ref types are unaffected by the single variant; there is no public platform prop.
  * **Token names** — `--lq-color-bg-primary`, `--lq-radius-control`, etc. are unchanged; only the single iOS value set is emitted.

> Why not auto-detect — There is one variant, so there is nothing to detect or select. Should a second variant ever return through ADR-0014's re-open path, the rule stands — platform is a consumer choice, never inferred from `navigator.userAgent` or viewport (§12.5).
