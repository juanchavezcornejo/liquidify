§05 
## Platform variant — iOS only.

> ⚠ Reduced to a single variant by ADR-0016 (v1) — Era one shipped three variants (iOS · iPadOS · macOS) selected via `<html data-platform>`. v1 collapses to **iOS only**: the engine renders the iOS Liquid Glass values as its single `:root` baseline and no longer reads `data-platform`. The macOS / iPadOS token *source files* (`tokens/src/raw/{macos,ipados}/**`) are retained on disk as archived source — nothing consumes them — so a variant can be revived via ADR (§22). There is no platform provider and no platform prop. Locked by §22 via **ADR-0016**; supersedes the three-variant model.

### The single variant 
The library renders the **iOS** Liquid Glass aesthetic. There is nothing to select — platform is not an axis a consumer chooses, infers, or overrides. The engine reads its `--lq-glass-engine-*` and material values from `:root`, emitted from `raw/ios/**` by the token codegen (§14). 

### Why iOS, and why only one (v1) 
iOS is the most vivid Liquid Glass variant per HIG and the largest Apple-aesthetic web audience. Three variants tripled the engine token matrix, the generated-CSS scoping, and the test matrix for a v1 whose wedge (§24.1) is the iOS look. Collapsing to one is the deliberate v1 scope cut (ADR-0016); the authored macOS / iPadOS values are kept as archived token source — not deleted — so reviving a variant is a codegen + ADR change rather than a re-derivation. 

### Retained vs archived 
| Concern | v1 |
| --- | --- |
| iOS token sources (`raw/ios/**`) | live — the single baseline the engine consumes |
| macOS / iPadOS token sources (`raw/{macos,ipados}/**`) | archived on disk; unread; the re-open path via ADR (§22) |
| `data-platform` · `PlatformProvider` · per-platform CSS scoping · `*_BY_PLATFORM` lookups · `*TokenPlatform` types | removed (ADR-0016); banned by `no_platform_switching` |

### What stays identical to the era-one contract 
  * **Component API surface** — props, events, ARIA roles, ref types. Unaffected by the variant cut (there was never a public platform prop).
  * **Token names** — `--lq-color-bg-primary`, `--lq-radius-control`, etc. The names are unchanged; only the single iOS value set is emitted.

> Why not auto-detect — Moot under v1: there is one variant, so there is nothing to detect or select. Should a second variant ever return through ADR-0016's re-open path, the era-one rule still stands — platform is a consumer choice, never inferred from `navigator.userAgent` or viewport (§12.5).
