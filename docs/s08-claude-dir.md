§08 
## The `.claude` directory.
`.claude/` holds four primitives: CLAUDE.md, skills, agents, and commands. Hooks are not among them — enforcement is agent-agnostic and lives at `.githooks/` at the repo root. There is no `rules/` subdirectory; that content lives as code-as-doc (TSDoc on the relevant exports). The skill set is three entries. 
### The remaining four primitives 
| Primitive | Path | What it owns · why it survived the cull |
| --- | --- | --- |
| CLAUDE.md | .claude/CLAUDE.md | Agent intent file. Sub-80 lines. Contents: project identity (3 lines), the 9 slash-command names (10 lines), the handful of rules that require agent intent rather than mechanical enforcement (~20 lines), pointers to the three durable sources. Read at every session start; every line is a tax on every turn. |
| Subagents | .claude/agents/ | Seven subagent system prompts. These are the prompts — not summaries of them. Capped at ~60 lines each per R12 in §18. Model field per the §09 routing matrix. Stable; only change with an ADR. |
| Slash commands | .claude/commands/ | Thirteen thin delegators. Each command names its target subagent and any deterministic preflight. Capped at ~30 lines each. |
| Skills | .claude/skills/ | Three skills. Procedural knowledge that cannot be expressed as TSDoc on a code symbol. See §08.3 below. |

### What is not in the .claude directory 
| Concern | Disposition | Where its content lives |
| --- | --- | --- |
| .claude/hooks/ | Moved | .githooks/ + scripts/checks/. Agent-agnostic. See §15. |
| .claude/rules/glass-layers.md | Deleted | TSDoc on `<Material>` and each L1–L3 layer module |
| .claude/rules/platform-precedence.md | Deleted | TSDoc on `<Material>`; iOS-only, no document-root platform attribute (ADR-0016) |
| .claude/rules/caching-discipline.md | Inlined | Folded into CLAUDE.md as a sub-20-line section |
| .claude/skills/token-conventions/ | Deleted | TSDoc on @liquidify/tokens entry point + the tokens README |
| .claude/skills/platform-variant-rules/ | Deleted | Same as the rule above — `<Material>` TSDoc; single iOS variant (ADR-0016) |
| .claude/skills/commit-style/ | Deleted | The commit-msg hook + .gitmessage template |
| .claude/skills/glass-engine-internals/ | Deleted | TSDoc on useGlass, `<Material>`, the three providers (§24.4) |

### §08.3 — Surviving skills 
Three skills live here. Each contains procedural knowledge that has no natural home in code TSDoc — they describe how to _perform_ a task, not what a symbol _is_. 

| Skill | What it teaches |
| --- | --- |
| spec-authoring/ | How to author an 11-section spec.md that passes spec_validate.py on the first try. Includes a worked example. Read by spec-writer subagent. |
| adr-writer/ | The ADR template, when to write one, how to phrase "Supersedes" cleanly. Read by any session that's about to commit a decision to docs/adr/. |
| verification-guardrail/ | How to produce a falsifiable PR description (§12). ~30 lines — most of the falsifiability load is carried by the conventional_commit.py and mutation_probe.py hooks, which refuse non-falsifiable commit messages mechanically. |

### §08.6 — MCP servers 
Two minimal MCP servers are declared: 

| Connector | Purpose | Notes |
| --- | --- | --- |
| Notion | Project-tracking source of truth — kanban with LQ-\d{3} identifiers | Credentials sourced from NOTION_API_KEY. Never committed. See §15 project-tracking sub-section. |
| Figma | Design-asset extraction during the per-component pipeline (step 03) | Read-only. Used by the figma-extractor subagent. The orchestrator session does not see raw Figma JSON. |

`.mcp.json` at the repo root declares these connectors stably. Field ordering is stable (matters for the prompt cache — see §14). Adding a new MCP server is an ADR-grade decision. 
> ⚠ Agent-specific extensionsBible · scope note — Other agents (Codex, OpenCode) may have their own equivalent directories (.codex/,.opencode/). They are permitted on the same terms as.claude/— an agent's private workspace, never a substitute for the deterministic enforcement at.githooks/ and scripts/checks/. See AGENT_HOOKS.md at the repo root for the operator-facing summary.
