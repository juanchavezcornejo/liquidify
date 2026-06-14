§10 
## The pipeline.
The pipeline has nine steps, with two things the bible demands layered onto the spine: _hook touchpoints_ at every stage that matters, and a _cross-model adversarial review_ between visual review and PR. The pipeline below is the canonical contract for how a component goes from "we want a Switch" to "Switch is released on npm." Slash commands automate the steps; the human chooses where to interrupt. 
### End-to-end flow 
| # | Step | Driver | Tier | Hook touchpoint | Exit criterion |
| --- | --- | --- | --- | --- | --- |
| 1 | Triage · pick component from §17 roadmap | Human | — | SessionStart banner | A ticket exists; sprint capacity confirmed; Figma reference identified. |
| 2 | Reference gather · Figma + SwiftUI + WAI-ARIA | doc-fetcher + figma-extractor | Haiku | — | A reference bundle in tmp/refs/<component>.md (gitignored). |
| 2a | Reconnaissance check · verify source pages match recon signatures | doc-fetcher · recon mode | Haiku | — | Each source page used in step 2 has a dom_signature matching one entry in docs/_recon/parser_config.generated.json. Anomalies halt the pipeline and flag for human triage; once-per-sprint /recon-refresh keeps the recon set current. See §08.3a. |
| 3 | Spec authoring · /spec <component> | spec-writer | Sonnet | PostToolUse · spec validate | spec.md exists, spec_validate.py passes, spec_locked.json snapshot is committed. |
| 4 | Spec review · human approves or rejects | Human | — | — | Sign-off committed in spec.md footer; or rejection & loop to 3. |
| 5 | Test authoring · /tests <component> | test-author | Sonnet | PostToolUse · format · typecheck | Mutation-probe inserted (one stub of impl returns a wrong default → test must fail). Probe is removed after green. |
| 6 | Implementation · /impl <component> | implementer | Sonnet | PostToolUse · format · typecheck | All unit + integration tests green. Mutation probe (now removed) was confirmed to fail before removal. |
| 6.5 | Visual review · vs Figma reference | visual-reviewer | Sonnet | — | Pixel-diff < threshold (1.5% macro / 0.5% per-pixel max delta). Refraction artefacts manually accepted by reviewer. |
| 6.75 | Adversarial review · cross-model | codex-plugin-cc + devils-advocate | Sonnet ↔ Opus | Stop hook | External-model review run on the diff. Findings are appended to PR. Severity Major or above must be addressed or have an explicit "won't-fix · ADR-XXXX" annotation. Bible · Vol I · Ch XII |
| 7 | Story authoring · Storybook page | implementer (continuation) | Sonnet | — | Three stories minimum: default, all-props-controlled, edge-case (empty / loading / error / disabled). |
| 8 | Documentation · README + Vitepress page | doc-writer | Sonnet | — | Component README follows §07 template. Vitepress page passes link-check. See §13. |
| 9 | PR + changeset · ship | Human + commit-style skill | — | PreToolUse · git push deny on protected branches | Changeset entry exists. PR description includes: spec link, ADR pointers, cost report, mutation-probe evidence, visual diff snapshot, adversarial-review summary. |

> Pipeline guarantee · falsifiability — Every step has an exit criterion that is mechanically checkable. There is no step whose only exit is "looks good." When a regression slips through, the post-mortem traces backwards through this table; if the failure was undetectable by every step's exit criterion, the criterion is revised (an ADR captures why)— not the developer blamed. Bible · Vol I · Ch X · Falsifiable verification
### Where the human chooses to interrupt 
The pipeline is not a bullet train. The human is expected to interrupt at three canonical points: **after step 3** (spec is the contract — get it right), **after step 6** (implementation diff before visual review wastes Sonnet tokens if the architecture is wrong), and **after step 8** (docs are where we lie to ourselves about what we actually built). Other interrupt points are valid but these three are the ones with the highest signal-to-cost ratio. 
✗ Auto-running 1 → 9
##### "Plan mode all the way through"
Tempting because the wall-clock time is shortest. The cost is a class of failure where the spec was subtly wrong, the test author over-fit to the spec, the implementer passed the over-fit tests, and the visual reviewer flagged something the spec author would have rewritten given a chance. By the time you notice, the diff is 800 lines and three subagent contexts deep.
✓ Stage gates at 3, 6, 8
##### Three short reviews beats one long one
Reviewing a spec costs five minutes of human time. Reviewing a finished component with a wrong spec costs an hour of rework and a discarded subagent context. The human's job is to be the cheapest source of judgment in the pipeline; placing them at the cheapest moments is good engineering.
