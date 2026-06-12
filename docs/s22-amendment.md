§22 
## Amendment protocol.
This document is canonical, but canonical does not mean immutable. The codebase will teach us things the document got wrong; the right response is to amend the document, not to ignore it. The protocol below is how amendments happen — what gates are required, how versioning works, how the cache (the prompt cache and the team's mental model) is protected from churn. 
### Amendment log 
The history of this document. New entries appear at the top. The latest entry is the current version stamped on the masthead. 

| Version | Class | Date | ADR | Summary |
| --- | --- | --- | --- | --- |
| v1.1.0 live | Structural | 2026-06-12 | 0016 (0006/0007 re-amended) | iOS-only engine (LQ-531). Platform-variant switching removed — single iOS `:root` baseline; no `data-platform`, no `PlatformProvider`, no per-platform CSS scoping or `*_BY_PLATFORM` lookups. macOS/iPadOS token *source files* retained on disk as archived source (re-open via §22). §05 reduced to a single variant; §12.5 matrix loses the platform axis; `no_platform_switching` checker added. |
| v1.0.0 | Structural | 2026-06-12 | 0011 · 0012 · 0013 · 0014 · 0015 · (0004/0006/0007 amended · 0010 retired) | Era two · §24 Liquid Glass component-library charter merged through the bible (LQ-511). Engine re-framed CSS/SVG-only — no WebGL, no capture (D1/D2); `material` scale `frosted · regular · clear` (D6); `<Theme>` · `<Material>` · `<Backdrop>` providers + universal `asChild` (D4/D7); glass obligatory with a solid a11y/perf floor (D3); pure npm distribution (D5). Front matter through §23 reconciled to §24; §17 roadmap replaced by the P0–P4 sequence; risk register and glossary re-keyed. |
| v0.1.0 | Initial | May 2026 | 0001 · 0002 · 0003 | Initial canonical bible. Glass engine four-layer model with tier negotiation; agent-agnostic Python git-hook enforcement (ADR-0001); coverage floors with a mandatory mutation probe (ADR-0002); rem-primary, tokens-only CSS unit policy (ADR-0003); the spec → tests → impl → docs pipeline; Notion LQ-XXX project tracking; and five bootstrap workstreams. |

### Classes of amendment 
| Class | Examples | Gate | Process |
| --- | --- | --- | --- |
| Editorial | Typo, broken link, factual correction with no behavioural change | One reviewer | Open a PR titled doc(bible): editorial · <summary>. Bump the document patch version (v0.1.x). No ADR required. |
| Clarifying | Re-phrasing for accuracy, adding a missing example, expanding a section without changing the rule it describes | One reviewer | Open a PR titled doc(bible): clarify · <section> · <summary>. Bump minor version (v0.x.0). No ADR, but reference any related ADR already accepted. |
| Substantive | Changing a "Never" / "Always" rule, changing a budget ceiling, adding or removing a sprint, retiring a subagent, changing the routing matrix | Two reviewers + ADR | Open an ADR first (docs/adr/NNNN-bible-amendment-...) and let it be reviewed. After acceptance, open the PR titled doc(bible): substantive · ADR-NNNN · <summary>. Bump major version (vX.0.0). Update the §22 changelog above. |
| Structural | Adding or removing whole sections; changing the four pillars; replacing the architecture model (e.g. reframing the glass engine's layer model) | Three reviewers + ADR + retro slot | An ADR plus a 30-minute retro discussion. Major version bump. Document published as the next major version only after both gates clear. The previous version is preserved in docs/legacy/ at a file path that matches the version. |

### Protecting the agent prompt cache 
Editorial and clarifying amendments are cheap; substantive and structural amendments invalidate the prompt cache for every project session. Two practical rules to contain that cost: 
  1. **Batch substantive amendments.** If three substantive items are accepted within a sprint, ship them in a single bible-bump rather than three sequential ones. The cache pays the miss tax once, not three times.
  2. **Announce major bumps in`SessionStart`.** The session banner prints "Bible at vX.0 · last amended YYYY-MM-DD · key change: …" so that a developer never starts a session against a stale mental model.

### Review cadence 
  * **Every sprint retro** — read the open ADR-pending list (§19) aloud. Decide for each: still pending (with reason), now ready to accept, defer with documented reason.
  * **Quarterly** — full bible read-through by one team member who did not author the most recent amendment. Their job is to flag inconsistencies and to propose deletions. Adding sections is easy; deleting them is the discipline.
  * **Annually** — full bible review with one external reader (a senior engineer outside the team). Outside eyes find load-bearing assumptions that have become invisible.

### The deletion principle 
> **Rule** — Always Prefer deleting a section over expanding it, when both are possible. A bible that grows monotonically becomes a bible no one reads. Each amendment cycle should ask: which section, paragraph, or rule is no longer pulling its weight? An amendment that nets out to zero or negative line count is the highest-quality kind. Rationale: agents read this document at session start. Tokens spent on stale sections are tokens not spent on relevant ones. Deletion is also a forcing function for clarity— if you cannot delete it, you have to explain why it earns its place.
