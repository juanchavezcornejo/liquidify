§02 ADR-0001 
## The four pillars.
Four load-bearing commitments. The second — Pillar 2 — is the one place where enforcement could be bound to a single agent, and is deliberately not. With Claude Code, OpenCode, and Codex all part of the toolchain, agent-bound enforcement is the wrong abstraction. Git is the abstraction all three agents share — so git is where enforcement lives. 
### Pillar 1 — Spec, then tests, then code 
The component `spec.md` is the single source of truth. Tests are generated from it. Implementation is generated from spec plus tests. Docs are generated from the spec. Nothing skips the spec. Coverage by itself is not evidence of correctness — the mutation probe is, and the spec is the anchor that makes the probe meaningful (§11, §12). 
> Tests fail first. Implementation makes them pass. Tests are never modified to accommodate implementation. · Pillar 1 · normative summary 
### Pillar 2 — Intent in code, enforcement in git 
> **ADR** — Locked by ADR-0001agent-agnostic enforcement — Enforcement is agent-agnostic git hooks; intent lives in code (TSDoc, spec.md, checker source). The pillar is deliberately not stated in any single agent's terms (no PreToolUse-style binding). CLAUDE.md exists as a short orientation file, not a rulebook.
Soft prose in a system prompt achieves roughly 60% compliance under context pressure. Imperative phrasing ("don't…") gets ~85%. Absolute phrasing ("NEVER…") gets ~95%. The residual 5% gap is the difference between a recommendation and a guarantee — and it cannot be closed by any agent-side instruction, because agents change. Claude Code one week, Codex the next, OpenCode the week after. The agents see the same git repo. So the residual 5% is closed by git hooks. 
Anything that _must not_ happen — committing without passing tests, force-pushing, modifying tests instead of implementation, scraping the HIG when a cache exists, inlining a raw `px` value when a token exists — is denied at `pre-commit` or `pre-push` by a Python checker. The checker exits non-zero; git refuses the commit. There is no agent-side bypass because there is no agent-side hook. 
The corollary: code is where rules live. The hook script (`scripts/checks/no_raw_css_units.py`) _is_ the rule about CSS units. The TSDoc on `PlatformProvider` _is_ the rule about platform precedence. `CLAUDE.md` stays small accordingly — the target is sub-80 lines. Anything that fits a hook is moved to a hook. Anything that fits TSDoc is moved to TSDoc. [→ §15](<s15-hooks-and-tracking.md>)
### Pillar 3 — Layered glass, never monolithic 
The renderer is composed of four explicit layers (§04). Layers 1–3 produce the baseline material in real HTML, server-renderable, accessible, form-aware. Layer 4 is opt-in WebGL for surfaces over moving content, and it falls back silently when WebGL is unavailable, the user prefers reduced motion, or we are in headless test mode. 
The structural commitment: **WebGL is never the primary renderer.** It is a progressive-enhancement layer. The DOM is the contract with the rest of the web platform — screen readers, focus management, text selection, autofill, keyboard navigation, all depend on it. The cost of choosing the inverse architecture is irrecoverable; we have seen teams attempt it and fail to ship accessibility-compliant components. 
### Pillar 4 — Token economy is an architectural concern 
Every agent session has a token budget. Sessions that consume 200K tokens for tasks that should take 25K are a workflow defect, not a model defect. We optimise for token economy in five compounding mechanisms (§14): 
  1. **Cached scrapes** — HIG and Figma exports committed to the repo, never re-fetched.
  2. **Subagent isolation** — workers run with their own context windows; orchestrator stays narrow.
  3. **Stable system prompts** — protect the prompt cache; CLAUDE.md and agent prompts only change with intent.
  4. **Routed tiers** — Haiku for plumbing, Sonnet for craft, Opus only for one-shot architectural decisions.
  5. **Code-as-doc** — TSDoc on entry points replaces a dozen MD files. Less to read, less to drift, less to cache-bust.

### How the pillars relate to the three sources of truth 
Pillar 1 lives in _code_ (spec.md and tests). Pillar 2 lives in _code_ (hooks) and _ADRs_ (ADR-0001 records why). Pillar 3 lives in _code_ (the layer architecture; TSDoc on each layer module). Pillar 4 lives partly in _code_ (the routing matrix in subagent frontmatter) and partly in operational discipline. None of the pillars require a Markdown document outside the three durable sources. This is the test for every new rule: if it doesn't fit code, Notion, or an ADR, it probably doesn't belong.
