§14 
## Token economy.
Context is a resource. Tokens are a budget. Every section above this one is _also_ a token-economy decision in disguise — the spec contract (§11) exists so that re-reading the implementation is unnecessary; the .claude directory (§08) exists so that on-demand instructions don't bloat every turn; the routing doctrine (§09) exists so that we're not paying Opus prices for Haiku work. This section makes the economics explicit. Bible · Vol I · Ch V + Ch XVII · Tricks 01 / 11 / 12
### Compounding mechanisms 
These are the levers that make this codebase cheaper to operate per component over time. Sprint 0 is expensive; Sprint 5 is not. The slope of that curve is what we are engineering. 

| Lever | Effect | Mechanism |
| --- | --- | --- |
| Prompt-cache stability | ~ 84% cache-hit on system prompt | The order in CLAUDE.md and in subagent system prompts is static-first, dynamic-last. Anything that varies across turns (timestamps, file lists, tickets) goes at the end. Anything that is stable across the whole session goes at the top. Cache-hits cost ~10% of cache-miss tokens. Bible · Ch XVII · Trick 01 |
| Spec as compression | ~ 30–40% fewer tokens per Sonnet turn | A locked spec is dense and authoritative. The implementer reads the spec, not the test file or the impl history. The spec is shorter than either. |
| Skill loading on demand | ~ 60–80% reduction vs always-on | .claude/skills/ are loaded by mention, not by default. The root CLAUDE.md mentions them by name and one-liner; the subagent decides whether to read the SKILL.md. |
| Subagent isolation | Per-task context, not session context | Each subagent runs with its own context window. The orchestrator passes a digest, not the conversation. Failed subagent runs do not pollute the orchestrator's context. |
| Tool Search for MCP | ~ 47% MCP token reduction | MCP tool schemas load on demand, not on every turn. Without it, the configured MCP servers cost ~18K tokens per turn even when unused. With it, they cost only when invoked. Bible · Ch XVII · Trick 12 |
| Auto-compact disabled | Predictable session shape | Auto-compaction silently summarises and drops information; the resulting session has unpredictable behaviour. We use explicit /compact and /clear only, with the human deciding the moment. Bible · Ch XVII · Trick 11 |

### Cost budgets per sprint 
The roadmap (§17) attaches a token-budget ceiling to each sprint. Crossing the ceiling is not automatic failure — it is a trigger for a budget review and an ADR. The ceilings are tracked through `ccusage` with weekly reports. 

| Sprint | Cost ceiling (orchestrator tokens) | Tier mix | Why this number |
| --- | --- | --- | --- |
| Sprint 0 · validation | ≤ 50K | ≥ 80% Haiku | One component shipped end-to-end. Everything is mechanical (scaffold, doc fetch, token sync). Crossing 50K means the pipeline itself is too expensive. |
| Sprint 1 · core controls (3 components) | ≤ 220K | ~ 78% Haiku · 18% Sonnet · 4% Opus | Three components × spec + tests + impl + docs. Opus spend is ≤ one initial spec for the new "form-control" category. |
| Sprint 2 · overlays (3 components) | ≤ 280K | ~ 76% Haiku · 19% Sonnet · 5% Opus | Overlays introduce focus management; one Opus turn for category spec. Some cross-component integration tests bump Sonnet share slightly. |
| Sprint 3 · navigation + data display | ≤ 300K | ~ 80% Haiku · 16% Sonnet · 4% Opus | Bigger components but most plumbing is now reusable. If we hit the ceiling, the diagnosis is usually visual-review thrash on contrast. |

### Protections against runaway cost 
  1. `--max-budget-usd` on every Claude Code session at the team level. The per-session ceiling is $5; per-day ceiling is $25; per-week per-developer is $80. The numbers are reviewable in `scripts/ccusage_report.py`. Hitting a ceiling does not block work — it requires a one-line note in the day's working log.
  2. Subagent parallelism cap: **three**. Spawning more than three subagents in parallel is forbidden by the `codex-plugin-cc` review. Beyond three, the orchestrator's context becomes a junk drawer of partial outputs; beyond five, it becomes a coordination problem the orchestrator was not designed to solve. Bible · Ch XVII · Trick 09
  3. `scripts/ccusage_report.py` runs as a weekly cron and posts to a `#ai-spend` channel. The weekly report contains: tier-share, top three consumers (subagent or human), MCP usage by server, and spend per shipped component.
  4. `--no-verify` on git is denied at the hook layer (`PreToolUse` on `Bash`). The bypass is one of the most expensive shortcuts in the bible's war stories — see Ch XVII war story #2. There is no path through this codebase that bypasses the pre-commit pipeline.

> **DANGER** — Anti-pattern · spend without throughput — If weekly spend rises and shipped-component count does not, that is the signal of the failure mode. The diagnosis is almost always one of: (1) Opus drift on routine work, (2) auto-compaction silently re-priming context, (3) MCP servers connected but unused. Address in that order.
### Protecting the prompt cache 
Cache invalidation is a hidden cost line. The cache is invalidated by any change to the system prompt prefix — including innocuous changes like updating a CLAUDE.md timestamp or adding a tool. The discipline: 
  * CLAUDE.md edits are intentional, not incidental. Reviewers reject CLAUDE.md changes that are reformat-only or comment-only because they pay the cache-miss tax for nothing.
  * Subagent system prompts are stable. They are versioned in `.claude/agents/` and only change with an ADR.
  * Tool definitions (in `.mcp.json` and skill frontmatter) are sorted stably. A reordering of fields is not a no-op for the cache.
