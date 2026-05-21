# AGENT_HOOKS.md · @liquidify/react

## The enforcement contract

Enforcement lives in `.githooks/` (POSIX shims) → `scripts/check.py` (Python orchestrator) → `scripts/checks/` (per-rule checker classes). This stack is agent-agnostic — shared by Claude, OpenCode, Codex, and CI. The three git-hook stages are:

| Hook | Trigger | Scope |
|---|---|---|
| `pre-commit` | `git commit` | Changed files; <5s |
| `commit-msg` | `git commit` | Commit message structure |
| `pre-push` | `git push` | Full tree; <90s |

Run `pnpm run check --stage <stage> --strict` to invoke any stage offline.

## Agent-specific extensions

Agents may keep private config in their own directory (`.claude/`, `.opencode/`, `.codex/`):
- **Commands** → `./<agent>/commands/` (thin delegators)
- **Subagents** → `./<agent>/agents/` (system prompts)
- **Skills** → `./<agent>/skills/` (procedural knowledge)

These are never substitutes for deterministic enforcement in `.githooks/` + `scripts/checks/`.

## Three sources of truth

| Source | Owns | Lives in |
|---|---|---|
| Code | What the library is/does | `packages/`, TSDoc, `spec.md` files |
| Notion | What work is happening (LQ-XXX) | External; repo holds only backlinks |
| ADRs | Why decisions were made | `docs/adr/` |

## Quick reference

- `pnpm run check --stage pre-commit` — format, lint, structural rules
- `pnpm run check --stage pre-push` — full verification
- `pnpm run setup` — install `.githooks/` into `.git/hooks/`
- Conventional Commits with `· LQ-NNN` suffix on `feat:`/`fix:`/`refactor:`
- Test-file changes require `Mutation-Probe:` trailer in commit body
