§19 
## Decisions · ADRs.
Twenty ADRs are locked, contiguous from 0001. Each records why a non-obvious decision was made; the canonical numbering is the `docs/adr/NNNN-*.md` files. An ADR is append-only — superseding a decision means writing a new ADR that names the old one, not editing history. 
### Locked ADRs 
| ADR | Decision | Scope |
| --- | --- | --- |
| ADR-0001 | Hook architecture · agent-agnostic, Python, git-first | Agent-agnostic stack rather than any single agent's PreToolUse / PostToolUse events. Three git stages: pre-commit, commit-msg, pre-push. Single Python orchestrator. Same code from git, CI, agents. Governs §15. |
| ADR-0002 | Coverage floors · 100% line · 85–90% branch · mutation probe hook-enforced | 100% line; 85% branch components, 90% branch glass. The mutation probe is a commit-msg trailer requirement. Floors sit high without new tautology risk because the probe carries the falsifiability load. Governs §12. |
| ADR-0003 | CSS units · rem-primary · tokens-only · no raw values | The primary unit, the allow-list of escape units (% · vh/dvh/svh/lvh · ch · fr), the deny-list (px · em · pt, raw colors, inline style, Tailwind utilities), and the path allow-list where raw values are permitted. Governs §04. |
| ADR-0004 | Glass engine styling · token-backed CSS classes, no computed inline style | Layers are pure style-builders emitting `--lq-glass-*` custom properties; a shipped stylesheet consumes them. No `style={...}` beyond the single token-reference carve-out. |
| ADR-0005 | Apple HIG + design tokens are authoritative · axe contrast warn-only | HIG/tokens are the source of truth; axe contrast violations on tokenised surfaces warn but never block. |
| ADR-0006 | Glass engine fidelity · material × perf refraction | Six SVG filters keyed by material × perf; per-material multipliers in TS; edge lensing as a high-volatility opt-in. iOS baseline at `:root`. |
| ADR-0007 | Glass engine surface contract | `useGlass` is the sole stamping authority for `data-glass-material` / `data-glass-perf`; a single element per surface; `GlassPrimitive` delegates. |
| ADR-0008 | In-house motion engine (`@liquidify/motion`) | WAAPI + a pure spring integrator + a shared rAF scheduler; no third-party animation runtime ships. Drives the Chrome warp and the liquid lens. |
| ADR-0009 | CSS/SVG engine · no capture | The engine never snapshots/rasterizes the backdrop; no WebGL, no L4. Three CSS/SVG layers. Enforced by `no_capture` and `engine_css_svg_only`. Supersedes the §04 four-layer model. |
| ADR-0010 | Material scale · `frosted · regular · clear`, with a11y floors | The single clarity axis, accessibility-graded; solid is the unnamed floor under `forced-colors` / no-`backdrop-filter`. |
| ADR-0011 | Provider surface · `<Theme>` · `<Material>` · `<Backdrop>`, plus `asChild` | Three orthogonal nestable providers, zero-config; `asChild`/Slot is the universal composition seam. Supersedes the §05 `PlatformProvider` model. |
| ADR-0012 | Glass is obligatory · solid is the accessible/perf floor | Every component consumes the engine; there is no glass-less variant. Solid is reached only by a11y/perf fallbacks. |
| ADR-0013 | Pure npm distribution (`@liquidify/react`) | Install + import; strict tree-shaking, per-component budgets, `"use client"` preserved, RSC/SSR-safe. Supersedes the §20 distribution framing. |
| ADR-0014 | iOS-only engine · platform-variant switching removed | The iOS values are the single `:root` baseline; no `data-platform`. macOS/iPadOS sources archived. Supersedes the §05 three-variant model. |
| ADR-0015 | Controlled/uncontrolled contract for value-bearing controls | Uncontrolled by default (`defaultValue`); controlled requires `value` + `onChange`; mismatch warns in development. |
| ADR-0016 | Public component API surface and data-attribute namespace | The shared prop vocabulary and the `data-*` attribute namespace every component exposes. |
| ADR-0017 | Semantic HTML and the per-component ARIA contract | Native elements first; the keyboard, focus, and ARIA obligations each widget owes. |
| ADR-0018 | Canonical size scale | The `mini · small · regular · large · xlarge` size scale shared across the catalog. |
| ADR-0019 | Increased contrast palette and opaque readability floor | `prefers-contrast` / `<IncreaseContrast>` remap colour tokens and supply an opaque light/dark fill; material selection and blur/warp/specular settings are untouched (LQ-903 amendment). Supersedes the ADR-0010 material demotion. |
| ADR-0020 | Component-catalog stories carry no bespoke styling | Stories use the providers and component props only; no inline style or ad-hoc CSS. |

### How to write the next ADR 
ADRs are small, declarative, and append-only. A new ADR is written when (a) a previously-locked decision is overridden — in which case the new ADR supersedes the old by name — or (b) a non-obvious decision needs a why-history that the code itself cannot carry. Template: 

```
- Status: Accepted | Rejected | replaced-by ADR-MMMM
- Date: YYYY-MM-DD
- Supersedes: ADR-LLLL | bible §NN | nothing
- Relates to: [LQ-XXX, LQ-YYY]   

What problem prompted the decision. What constraints existed.

The decision in declarative present-tense.
Tables, allow-lists, deny-lists as needed.

What follows from the decision — both intended and accepted costs.

Each rejected option with a one-sentence why-not.
```

The `adr-writer` skill (§08.3) carries the worked guidance for using this template well. Length: most ADRs land between 40 and 100 lines of Markdown. ADRs longer than that suggest a decision that should be decomposed.
