§09 
## Model routing doctrine.
Capability is not the question. _Cost-per-correct-decision_ is. The bible's 80/15/5 rule is not aspirational here — it is a hard budget enforced by subagent definitions, by the orchestrator's planning prompt, and by weekly `ccusage` review. A model that drifts upward in tier-share without an ADR justifying it is a regression, not an upgrade. Bible · Vol I · Ch IV
### The 80 / 15 / 5 budget 
| Tier | Target share | Hard ceiling | What it does in this codebase |
| --- | --- | --- | --- |
| Haiku 4.5 | ≥ 80% of turns | — | Mechanical work: doc-fetcher, figma-extractor, file scaffolding, link-checking, inventorying tokens. Anything that has a deterministic verifier and a small input window. If a Haiku failure can be detected by a script, route to Haiku. |
| Sonnet 4.6 | ~ 15% of turns | ≤ 20% sustained | Default orchestration tier. Spec authoring, test authoring, implementation, visual review, doc writing. Sonnet is the workhorse — almost every interactive session lives here. |
| Opus 4.7 | ~ 5% of turns | ≤ 8% sustained ADR-pending · 0021 | Reserved for: (a) initial spec for a new category of component (overlay, navigation, data-display) where prior art is sparse, (b) glass-engine internals changes that touch the SVG filter or the layered model, (c) post-mortem analysis when a war story unfolds. Never the default. Never for routine review. |

> **Rule** — Never Hook-enforced (advisory) Promote a session to Opus mid-flow without an ADR pointer in the commit. The SessionStart hook prints the current model and a one-line note: "If you escalate, the next commit must reference an ADR justifying the escalation, or the codex-plugin-cc review will reject it." Drift happens silently otherwise— a developer reaches for Opus once, the routine ossifies, the monthly bill triples, and no one can point to when it started. Rationale: the bible's war story #3 (model drift) describes a 14-day window where every team member silently bumped to a stronger model for "tricky" tickets. Cost went up 4×; merge quality did not change. The audit trail for tier escalation is the ADR system, not Slack messages.
### Per-task routing matrix 
This matrix is canonical. Subagent definitions in `.claude/agents/` have a `model:` field that must match this table. The `verification-guardrail` skill checks alignment on every PR. 

| Task | Tier | Why this tier and not the next one up |
| --- | --- | --- |
| Fetch React 19 / SwiftUI / WAI-ARIA docs | Haiku | Pure retrieval. The orchestrator already framed the question. |
| Extract token values from a Figma node ID | Haiku | Schema-bound. JSON in, JSON out. Sonnet is wasted here. |
| Scaffold a new component folder (the 5-file shape) | Haiku | Deterministic templates. component_scaffold.py is preferred when possible — only fall back to Haiku if the template needs interpolation that the script cannot do. |
| Author a component spec (spec.md) | Sonnet | Requires reasoning across token system, platform variants, prior specs, and a11y constraints. Haiku skips edge cases. Opus over-elaborates. |
| Author tests (Vitest + Playwright + visual) | Sonnet | Mutation-probe needs to construct a falsifiable test, not a tautology. Haiku produces tests that pass trivially. |
| Implement a component to pass its tests | Sonnet | Standard interactive coding. Branch from the spec, run typecheck, run tests, iterate. This is the dominant tier-share by turn count. |
| Visual diff review against Figma reference | Sonnet | Multimodal comparison against a screenshot. Haiku can do approximate matching; Sonnet catches refraction artefacts and contrast regressions. |
| Write the component README + Vitepress page | Sonnet | Docs are documents, not summaries. Sonnet writes prose that holds up. See §13. |
| Initial spec for a new category (e.g. first overlay) | Opus | One-shot per category. The output becomes the template Sonnet uses for siblings in that category. Cost amortises across 3–8 components. |
| Glass engine internals change (SVG filter, layer composition) | Opus | This is the load-bearing part of the library. A regression here cascades into every component. Cross-model adversarial review (§10.5) is mandatory. |
| Post-mortem of a production incident | Opus | Reasoning under uncertainty across logs, commits, and prior ADRs. Worth the spend; happens rarely. |

### How routing is verified 
  1. **Static check.** The `model_routing.py` checker (LQ-70B B20) reads every `.claude/agents/*.md` frontmatter and asserts the `model:` field names a valid routing tier — `opus`, `sonnet`, or `haiku`. The **tier** is what is enforced, not the version: the bare tier alias is canonical, and a fully-versioned `claude-<tier>-<version>` form is also accepted. Bible · Ch XVII · Trick 13
  2. **Runtime telemetry.** `ccusage` emits a per-day breakdown by model. The weekly cost report `scripts/ccusage_report.py` compares actual tier-share to the 80/15/5 target and flags drift > 5pp on any tier.
  3. **Adversarial check.** The `devils-advocate` review (run as a Stop hook, see §15) is a different model from whatever wrote the change. If Sonnet implemented, Opus reviews; if Opus implemented, Sonnet reviews. Same-model self-review is forbidden — it confirms its own assumptions. Bible · Vol I · Ch XII

✗ The cost of ignoring routing
##### Default-to-Opus culture
Every developer reaches for the strongest model "to be safe." Spend grows super-linearly with team size. By the time the bill arrives, the habit is entrenched and rolling it back feels like a downgrade. (See: war story #3, Ch XVII.)
✓ The cost of enforcing routing
##### Friction at the moment of escalation
Writing an ADR to justify Opus on a particular ticket takes 5–10 minutes. That is the price of the audit trail. The same ADR also signals to the rest of the team that this category of work is genuinely harder — useful intelligence about where the library is weak.
