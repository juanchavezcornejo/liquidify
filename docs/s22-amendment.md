§22 
## Amendment protocol.
This document is canonical, but canonical does not mean immutable. The codebase will teach us things the document got wrong; the right response is to amend the document, not to ignore it. The protocol below is how amendments happen — what gates are required, how versioning works, how the cache (the prompt cache and the team's mental model) is protected from churn. 
### Amendment log 
The history of this document. New entries appear at the top. The latest entry is the current version stamped on the masthead. 

| Version | Class | Date | ADR | Summary |
| --- | --- | --- | --- | --- |
| 1.0.0 live | Initial | 2026-06-14 | 0001 – 0020 | Canonical bible, first release. Twenty ADRs locked, contiguous from 0001. The glass engine is CSS/SVG-only — three layers, no capture, no WebGL (ADR-0009); the `material` scale is `frosted · regular · clear` (ADR-0010); the `<Theme>` · `<Material>` · `<Backdrop>` providers with universal `asChild` (ADR-0011); glass is obligatory with a solid a11y/perf floor (ADR-0012); pure npm distribution (ADR-0013); a single iOS platform baseline (ADR-0014); accessibility is colour-only (ADR-0019). Agent-agnostic Python git-hook enforcement (ADR-0001), coverage floors with a mandatory mutation probe (ADR-0002), and the rem-primary tokens-only CSS unit policy (ADR-0003) underpin the spec → tests → impl → docs pipeline and Notion LQ-XXX tracking. |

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
  2. **Announce major bumps in`SessionStart`.** The session banner prints "Bible at vX.0 · last amendment YYYY-MM-DD · key change: …" so that a developer never starts a session against a stale mental model.

### Review cadence 
  * **Every sprint retro** — read the open ADR-pending list (§19) aloud. Decide for each: still pending (with reason), now ready to accept, defer with documented reason.
  * **Quarterly** — full bible read-through by one team member who did not author the most recent amendment. Their job is to flag inconsistencies and to propose deletions. Adding sections is easy; deleting them is the discipline.
  * **Annually** — full bible review with one external reader (a senior engineer outside the team). Outside eyes find load-bearing assumptions that have become invisible.

### The deletion principle 
> **Rule** — Always Prefer deleting a section over expanding it, when both are possible. A bible that grows monotonically becomes a bible no one reads. Each amendment cycle should ask: which section, paragraph, or rule is no longer pulling its weight? An amendment that nets out to zero or negative line count is the highest-quality kind. Rationale: agents read this document at session start. Tokens spent on stale sections are tokens not spent on relevant ones. Deletion is also a forcing function for clarity— if you cannot delete it, you have to explain why it earns its place.
