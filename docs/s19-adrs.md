§19 
## Open decisions · ADRs.
Three ADRs are locked. The bible-internal placeholder references (ADR-pending 0017, 0018, 0024, etc.) are mnemonics; the canonical filesystem numbering starts at 0001, so the placeholders land at 0004 and up as `docs/adr/` files when their triggers fire. 
### Locked ADRs 
| ADR | Decision | Scope |
| --- | --- | --- |
| ADR-0001 | Hook architecture · agent-agnostic, Python, git-first | Locks an agent-agnostic stack rather than any single agent's PreToolUse / PostToolUse events. Three git stages: pre-commit, commit-msg, pre-push. Single Python orchestrator. Same code from git, CI, agents. |
| ADR-0002 | Coverage floors · 100% line · 85–90% branch · mutation probe hook-enforced | 100% line; 85% branch components, 90% branch glass. The mutation probe is a commit-msg trailer requirement, not just a discipline. Floors sit high without new tautology risk because the probe carries the falsifiability load. |
| ADR-0003 | CSS units · rem-primary · tokens-only · no raw values | Fills a gap not previously decided. Locks the primary unit, the allow-list of escape units (% · vh/dvh/svh/lvh · ch · fr), the deny-list (px · em · pt, raw colors, inline style, Tailwind utilities), and the path allow-list where raw values are permitted. |

> Era-two locks (§24 · LQ-511) — `docs/adr/` also carries the era-two charter decisions: **ADR-0011** css-svg-no-capture (D1/D2), **ADR-0012** material-a11y-scale (D6), **ADR-0013** provider-surface (D4/D7) are **new locks**; **ADR-0004 / 0006 / 0007** are amended for era two and **ADR-0010** (WebGL coverage carve-out) is **retired**. The "pending placeholders" table below predates the filesystem ADRs (0004 + already exist on disk) and is a **mnemonic list only** — the canonical numbering is the `docs/adr/NNNN-*.md` files (see ¶1). Several pending questions are now resolved or moot: the polymorphism contract (0004 mnemonic) → ADR-0013 (`asChild`, D4); GlassRoot mount strategy (0009 mnemonic) → `<Material>` zero-config auto-mount (§24.4); the RSC boundary (0010 mnemonic) → `use_client_preserved` / D5 (ADR-0015); the animation primitive (0007 mnemonic) → ADR-0008 (in-house motion). The worker-bridge and perf-probe mnemonics (0016 / 0017) are **moot** — WebGL and OffscreenCanvas are gone (ADR-0011).

### Pending — bible-internal placeholders 
Filesystem ADRs 0001–0003 occupy the first slots, so these placeholders land as `docs/adr/0004-*.md` through `docs/adr/0020-*.md` when their triggers fire. 

| ADR | Question | Decision by | What it needs |
| --- | --- | --- | --- |
| ADR-0004 | Polymorphism contract: asChild + Slot composition vs render-prop vs both | Before Sprint 1 | Prototype on Switch (Sprint 0). Consumer feedback from one external team. Comparison against Radix and Ark conventions. |
| ADR-0005 | Apple HIG + design tokens are authoritative · axe color-contrast warn-only | **Accepted 2026-05-27** | See `docs/adr/0005-apple-hig-authoritative.md`. Enshrines HIG/tokens as the source of truth; axe contrast violations on tokenised surfaces warn but never block. |
| ADR-0006 | Token theming · single dark/light pair or full useTheme() contract | Before Sprint 2 | Survey of consumer expectations. Cost estimate for the override machinery. Style Dictionary can express the override layer cleanly. |
| ADR-0007 | Animation primitive · in-house spring · Framer Motion peer · CSS-only with View Transitions | Before Sprint 2 | Bundle-size implications. View Transitions support uneven; Framer Motion heavy and React-only; in-house is yet another thing to maintain. Prototype each on Modal. |
| ADR-0008 | peerDependencies policy · how aggressive on minimum versions | Before public RC | Default proposal: react ≥ 19.0.0, react-dom ≥ 19.0.0, no other hard peers. Validate with one downstream integration. |
| ADR-0009 | <GlassRoot> mount strategy · required vs graceful fallback | Sprint 0 retro | Required = simpler engine, consumer footgun. Fallback = each component ships its own filter copy (more bytes). Driven by Sprint 0 prototype. |
| ADR-0010 | RSC boundary · blanket "use client" vs split entry points | Before Sprint 3 | Split adds maintenance complexity but unlocks server-streaming. Need consumer evidence RSC matters for adoption. |
| ADR-0011 | Apple HIG / Liquid Glass scrape policy · counsel review | Before public RC | External legal review of scrape rate, cache retention, redistribution stance, attribution wording. ADR is written even if conclusion is "what we do is fine." |
| ADR-0012 | "Liquid Glass" descriptive use in public docs & marketing | Before public RC | Co-decided with ADR-0011. Continue as descriptive technique name (with attribution) or rename publicly. Code identifiers do not change either way. |
| ADR-0013 | React Compiler matrix · separate CI job or assume parity | When React Compiler GA | Adds CI time; adds a second visual snapshot baseline. Likely separate job for the glass engine; assume parity for components. Validate with one component. |
| ADR-0014 | Per-component snapshot threshold tuning · laxer for stochastic refraction | Sprint 3 retro | Modal blur over animated content may need 2.0% / 0.7% instead of the 1.5% / 0.5% default. Per-component overrides are explicit ADRs, never silent. |
| ADR-0015 | Opus tier-share ceiling · 8% vs 5% sustained | Sprint 2 retro | Data from Sprints 0–1. If within budget on the 80/15/5 split, tighten to 80/16/4. |
| ADR-0016 | Worker bridge transferable contract · ownership semantics for OffscreenCanvas | Glass engine sprint that introduces cinematic tier | The "no SharedArrayBuffer" stance is locked. The remaining decision is the per-surface transfer cadence. |
| ADR-0017 | Perf-probe pass criteria · what counts as "cinematic tier passed the budget" | Glass engine sprint as above | Calibration on representative scene. Cache key (UA + GPU vendor hint) policy. |
| ADR-0018 | Token --lq-bp-* naming · keep Tailwind-aligned numerics or rename | Before Sprint 1 | Tailwind's sm/md/lg/xl/2xl is industry-familiar but couples our breakpoint naming to a tool we don't ship. Default: keep, document the deliberate alignment. |
| ADR-0019 | Notion schema for LQ tickets · what fields are required on every card | Before LQ-010 | Title, status, ADR-references, originating spec section. Possibly: estimated tier-share, target sprint. Decision lives in Notion's database schema — ADR records why those fields and not others. |
| ADR-0020 | Visual snapshot storage · in-repo vs git-LFS vs external store | When snapshot dir exceeds 50MB | In-repo is fine for v0.1. LFS at threshold. External store (S3) only if LFS bandwidth becomes a constraint. |

### How to write the next ADR 
ADRs are small, declarative, and append-only. A new ADR is written when (a) a previously-locked decision is overridden — in which case the new ADR supersedes the old by name — or (b) a non-obvious decision needs a why-history that the code itself cannot carry. Template: 

```
- Status: Accepted | Rejected | Superseded by ADR-MMMM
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
