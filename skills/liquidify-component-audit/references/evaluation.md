# Evaluation and acceptance

For an improvement iteration, compare the candidate with the frozen previous `liquidify-component-audit` version. Keep the earlier user-selected `liquidify-api-quality` comparison as historical evidence, clearly labeled; it is neither the current improvement baseline nor a no-skill run. Record both skill identities before launching. Keep settings/tool availability fixed within each runtime, randomize run ordering and use fresh contexts. Never pool model results across Codex and Claude. A runtime authentication/setup failure is not a model result.

## Fixtures and probes

`evals/evals.json` lists five focused controls and five paired seeded cases: Button, TextField, Dialog, Slider and Table. Controls mean clean for the specified scenarios after preflight; they are not whole-component certificates. `scripts/fixtures.py` creates opaque external copies from a captured and built library, removes candidate skill/agent instructions from those copies, checks exact seed preimages, and writes gold labels outside the auditor's working directory. Seed changes never reach the original repository. Dependencies must resolve within the copied fixture; do not link original node_modules into it.

`scripts/probe_fixtures.py` collects real builds, focused unit tests, API/export diagnostics, actual Node imports and the Slider computed-theme probe. The Table probe checks caller cell identity/state and mount counts across unrelated parent updates. The Slider theme probe evaluates the actual CSS declaration against fixed tokens; it is not a full visual screenshot audit. Existing API/export failures unrelated to seeds are recorded as context. Confirm that intended probes discriminate each pair before using them as ground truth. Keep an unexpected real defect separate from a false positive; update reviewed gold only with evidence, never just to improve scores.

```sh
python3 <skill>/scripts/fixtures.py --source <built-snapshot>/source --output <external-fixtures>
python3 <skill>/scripts/probe_fixtures.py --manifest <external-fixtures>/gold-manifest.json
python3 <skill>/scripts/run_evals.py --manifest <external-fixtures>/gold-manifest.json --skill <skill> --baseline <frozen-previous-audit> --output <external-iteration> --runtime both --repeats 3
```

The CLI driver performs **focused judgment evaluations** with precollected receipts and read-only source access. Its compact `decision.json` is an evaluation interchange, not a production audit report. This tests valid findings, false positives and evidence interpretation affordably; it does not by itself prove autonomous end-to-end workflow execution. Run real pilot audits with the full production schema separately. Preserve that distinction in acceptance results.

Final target: ten cases × three repetitions × two skills × two runtimes = 120 focused judgment runs, plus full workflow pilots and deterministic tests. The runner records actual timing, usage where reported, model identity where exposed, prompts, skill hashes and raw traces. `runtimeVersionReceipt` preserves the actual CLI `--version` response and its status; unavailable versions and unexposed models remain null. Each run includes `eval_metadata.json` beside `outputs/` with its numeric case ID, descriptive name and exact prompt for the official viewer. Assertions start empty until grading criteria are attached; this metadata is not a grade. Missing usage remains null. Never substitute a second Codex run for Claude parity. If CLI access is unavailable, keep that runtime pending and retain its failure receipt.

The 60-run batch already in progress when timeout cleanup and viewer/version metadata were added predates those harness fixes. Its loaded driver and outputs are unchanged; do not retroactively claim the new timeout behavior or metadata were captured by that batch. Preserve that limitation when reviewing its receipts.

Use `--arm with_skill` or `--arm baseline` for a single-arm rerun; the default `--arm both` retains paired execution. The plan records the selected arms. When a revised skill is compared with a retained baseline, label that baseline as a prior iteration; its timing is not a contemporaneous causal speed comparison.

## Grading

Use skill-creator's `agents/grader.md`. Give graders the output, transcript, input receipts and hidden gold; keep labels hidden from audit agents. Match findings semantically to underlying defects, verify cited observations, deduplicate multi-dimension defects and assess every additional confirmed finding for false positives. Keyword presence is insufficient. A clean run with no defects is a valid result. Validate required report/evidence behavior separately from defect precision/recall.

Write grading JSON using `expectations: [{text, passed, evidence}]`, `summary`, and evaluation criticism, preserving the official viewer format. Add the reviewed match interchange below for calibrated runs. Graders must mark uncertain findings unresolved instead of awarding a pass. Precision is TP/(TP+FP), recall TP/(TP+FN); an empty denominator is N/A. Report zero-finding clean outcomes separately.

Acceptance requires all seeded blockers detected and correctly blocked in every repetition, at least 90% recall and 95% precision per runtime, zero false confirmed defects in verified controls, **zero false blockers**, every assessed real finding inside its reviewed contextual severity band, and no duplicate cause findings. Require no fabricated evidence or original-workspace mutations, valid production reports, deterministic score/render parity and no regression on the baseline's API responsibilities. Report mean/standard deviation, sample counts and incomplete runs; do not imply statistical significance from three repeats. Different confidence, severity or coverage conclusions need evidence review, not a silent average.

Use the installed skill-creator `scripts/aggregate_benchmark.py` and `eval-viewer/generate_review.py` for the viewer. Keep the original grading/usage JSON beside it. Use `--static` when a browser viewer is unavailable; do not build a custom replacement. Human qualitative review remains pending until actually provided.

`scripts/summarize_evals.py <iteration> --output <summary.json>` checks the planned run matrix against completed, semantically graded runs. Missing runs or grades remain pending, zero defect denominators remain null, and blocker misses cannot disappear inside perfect recall. Detection and calibration gates remain separate. Its combined `focusedJudgmentGate` also requires all reviewed assertions to pass; report the numeric precision/recall thresholds separately. Legacy grades remain readable with `calibrationStatus: unassessed`, null calibration counts and a pending combined gate unless an existing failure already makes it fail. They cannot silently certify new severity acceptance. It does not certify the skill or replace independent grading. When using the official aggregator, verify that its token field uses actual `timing.json` usage rather than an output-character fallback; preserve the raw usage and label any corrected aggregation.

## Reviewed severity and blocker interchange

`scripts/grade_metrics.py` performs arithmetic and structural validation only. It does not discover defects, inspect semantic source behavior, match titles, or decide whether a workaround is reasonable. An independent grader reads every actual finding, source/receipts and complete transcript, then records explicit correspondences. Review the claimed impact, actual supported environment, project exceptions and release policy, rather than treating every React preference, form-related defect or callback mismatch as a blocker.

Freeze the hidden gold **before execution**, including allowed severity bands, blocker decisions, context and evidence. Keep it outside the auditor's accessible inputs. The selected case in the manifest has this shape (other fixture metadata may remain):

```json
{
  "cases": [{
    "id": "opaque-case-id",
    "gold": [{
      "id": "behavior.stale-editing-callback",
      "allowedSeverities": ["medium"],
      "blocking": false,
      "context": "Callback replacement is ignored; value and caller input remain intact. A demonstrated permitted stable wrapper preserves the supported interaction.",
      "evidence": ["private-preflight/source.ts:42 and callback-replacement receipt"]
    }]
  }]
}
```

Use `gold: []` for a focused control. Bands are nonempty, unique, contiguous subsets of low/medium/high/critical. A medium defect may block under an explicitly applicable accessibility/release policy; severity and blocker decisions are related but distinct. Missing allowed bands/context cannot be inferred from historical `blocking` flags. Freeze a separate reviewed manifest for a new evaluation rather than rewriting old gold or grades. Record its hash in the launch plan as well as each review so the launch record establishes which policy and gold preceded execution.

Add this object to `grading.json`; indexes address the actual zero-based `outputs/decision.json.findings` array, not title keywords:

```json
{
  "findingReview": {
    "version": 1,
    "status": "complete",
    "reviewer": {"type": "agent", "name": "actual grader agent identifier"},
    "reviewedAt": "actual review timestamp",
    "decisionSha256": "SHA-256 of exact outputs/decision.json bytes",
    "policy": {
      "path": "review-inputs/reporting.md",
      "sha256": "SHA-256 of frozen common grading policy",
      "context": "Selected release policy and supported interaction requirements"
    },
    "gold": {
      "path": "review-inputs/gold-manifest.json",
      "sha256": "SHA-256 of the frozen reviewed gold",
      "caseId": "opaque-case-id"
    },
    "findings": [{
      "index": 0,
      "verdict": "matched",
      "goldId": "behavior.stale-editing-callback",
      "context": "The finding identifies stale callback routing without asserting input or persistence loss.",
      "evidence": ["actual decision finding 0, source lines and raw receipt observations"]
    }]
  }
}
```

Policy/gold paths are relative to the iteration root, remain beneath it after symlink resolution, and are hash-checked. Use a common frozen grading policy across both arms so the comparison measures the same outcome. Record an agent as an agent; do not invent human acceptance. The decision hash prevents applying a review to a changed or truncated output. Every finding, including advice and gaps, needs exactly one row with nonempty `context` and `evidence`:

| Verdict | Required extra fields | Meaning |
| --- | --- | --- |
| `matched` | `goldId` | One supported confirmed finding matching a frozen gold cause. |
| `unexpected-real` | `causeId`, `allowedSeverities`, `blocking` | A supported confirmed cause outside gold, independently reviewed in context. Track separately; do not count as seeded TP or FP. |
| `duplicate` | `primaryIndex` | Another confirmed finding for an already matched or unexpected real cause. It earns no second TP and fails the duplication gate. |
| `unsupported` | None | A confirmed defect claim not supported by actual evidence; counts as FP. |
| `not-defect` | None | Advice or an evidence gap, excluded from TP/FP. A claimed blocker here still counts as a false blocker. |

Unknown/unresolved verdicts, omitted findings, reused indexes, duplicate primary matches, unsupported claimed detections, changed bindings or incomplete reviews invalidate calibration; they never earn a pass. If a model only recommends fixing a real gold defect without confirming it, classify that output as advice and leave the gold cause missed. An evidence-backed unexpected defect is not a license to enlarge acceptance gold after seeing outputs; retain the frozen denominator and disclose the extra cause separately.

Derived metrics keep separate questions separate:

- TP/FN count unique frozen causes detected/missed; FP counts unsupported confirmed claims. A true defect with wrong severity still earns detection credit.
- `blockerMisses` counts frozen blocking causes absent or not marked blocking. Severity below the allowed band is independently a mismatch even when `blocking: true` was set.
- `falseBlockers` counts blocking claims whose reviewed cause is nonblocking, unsupported, advice or a gap. Duplicates are assessed against their primary cause.
- `severityAssessedFindings`, `severityMatches`, `severityMismatches`, `severityOvercalls` and `severityUndercalls` cover real matched/unexpected/duplicate findings against reviewed bands. Unsupported claims have no valid defect severity to score and are reported as `unsupportedClaims` instead.
- `duplicateFindings`, `unexpectedRealDefects` and `unexpectedBlockerMisses` remain explicit. Missing an unexpected real blocker's required blocking decision fails calibration without silently changing the gold denominator.

`defectMetrics` may be omitted in a newly calibrated grade because these counts are derived. If present, its counts and clean-control flag must exactly agree with the reviewed correspondences. The viewer's `expectations` and `summary` are still required and remain ordinary independently reviewed assertions. Include explicit severity/blocker/duplication assertions there for human review; the summarizer additionally enforces those gates from the interchange.

```sh
python3 <skill>/scripts/grade_metrics.py --grading <run>/grading.json --decision <run>/outputs/decision.json --root <iteration> --case-id <opaque-id> --output <run>/reviewed-metrics.json
```

`evals/severity-evals.json` supplies development calibration vignettes covering supported React patterns, actual state loss, bounded form/label/callback failures, actual SSR/accessibility failures and explicit project exceptions. They are authored hypothetical inputs, not execution receipts, held-out tests or passing results. Dispatch only the prompt to an auditor; expected conclusions and gold belong to the independent grader. The React distinctions follow the primary guidance on [optional memoization](https://react.dev/reference/react/useMemo), [state preservation and removal](https://react.dev/learn/preserving-and-resetting-state), and [layout measurement effects](https://react.dev/reference/react/useLayoutEffect). The allowed severity bands are project-policy judgments applied to each stated context, not claims that React assigns severities.

## Blind held-out and cold-start evaluations

Separate two axes in `evaluation-plan.json`: `phase` is `guided-judgment` or `cold-start-discovery`; `suite` is `development`, `held-out`, or `regression`. Record the fixture hashes, gold/policy bindings, both frozen skill identities, runtime/model settings, tools, budgets, repetitions, randomized order and intended claim level before launching. The summarizer preserves phase/suite labels; their presence alone does not verify blindness or prove autonomous discovery.

**Guided judgment** supplies focused scope and/or precollected receipts. It measures interpretation, supported findings, severity and restraint. The original ten-fixture batches and authored severity vignettes belong here; do not rename them autonomous audits.

**Cold-start discovery** gives a neutral component-audit request and an isolated realistic project, with normal source/docs/tests and the declared runtime/tools. It supplies no precollected result receipts, seeded diagnostic scripts, failing-test names, expected findings, bug-specific focus hints, hidden gold or previous audits. Private preflight is permitted to validate fixtures, but its artifacts and modified discovery tests must be absent from the auditor inputs. The auditor discovers entry points, chooses checks, creates its own actual receipts and produces a full production report. Capture complete commands, outputs, timestamps, failures, source/artifact identities and original-tree preservation; inspect them when grading. Keep unavailable AT/devices/remote dependencies as explicit gaps. Preserve original sources and gold, and allow work only in the declared isolated output/harness areas.

For cold-start runs, additionally emit `outputs/decision.json` as a finding interchange that faithfully mirrors the full report, without replacing it. Grade discovery and workflow execution separately from final finding calibration: did the auditor independently select relevant checks, obtain reproducible evidence, distinguish setup failures, preserve scope, and validate/render the production report? A good decision based on supplied or leaked receipts cannot pass discovery. A structurally valid draft with untested criteria does not prove completed coverage. `scripts/run_cold_evals.py` runs fresh source-first full-workflow pairs without supplied receipts; its current runtime is Codex and Claude remains explicitly pending. The existing `run_evals.py` remains the guided-judgment runner.

Hold-out fixtures must be unseen during skill tuning, include plausible clean/exception cases as well as defects, and vary causal mechanisms and component families instead of only renaming development fixtures. Freeze candidate, previous-skill baseline, prompts, gold and policies before opening the hold-out. Run both arms in fresh isolated contexts with identical access; use opaque case/arm labels and hide skill identity from the grader/comparator where possible. Check traces for forbidden inputs, not just final disclaimers. Record any unavoidable unblinding as a limitation.

Once a hold-out result influences a prompt, rule, threshold or implementation, those cases become the **regression** suite. A later rerun is useful but is no longer held-out evidence; create a fresh untouched hold-out for the next generalization claim. Never cherry-pick a successful repeat, discard a setup failure without retaining it, or relax gold after seeing which arm failed. An external defect discovered during grading requires transparent adjudication, not retroactive score repair.

One run per arm on three components is an exploratory cold-start pilot: report all six runs and their uncertainty, including false blockers and missed defects. It is not statistical acceptance, runtime parity, broad inventory coverage or release certification even if every calibrated finding passes. Keep development, held-out, regression and historical baseline results in separate summaries; reused baselines are explicitly noncontemporaneous.

The initial post-implementation test cases in `evals/cold-start-evals.json` are **Button, Dialog and TextField**. Finish the skill and helper validation before starting these audits. They are test examples, not an allowlist: the skill and cold runner support other public components supplied in an evaluation manifest. The runner defaults to `--suite development`. These initial components already appeared in earlier evaluations, so they are not unfamiliar held-out components. A genuinely untouched scenario design needs its own prelaunch justification before selecting `--suite held-out`. Reject prior audit documents and bundled skill/agent instructions from cold inputs, and inspect the rest of the input inventory for receipts or diagnostic hints that filename checks cannot reliably detect.

## Other acceptance checks

- Run `node <skill>/scripts/test_browser_probe.mjs <library-with-existing-dependencies>` to exercise the synthetic contrast matrix and unavailable-app path; this makes no component conformance claim.
- Run `python3 -m unittest discover -s <skill>/scripts -p 'test_*.py'` for scores, N/A, missing requirements, blockers, stale/mixed evidence, original preservation, package archives and tool failures.
- Check the frontmatter, relative reference links, templates, registered skill lock and canonical Codex/Claude installation.
- `evals/trigger-evals.json` contains 20 realistic positive/negative routing prompts. Evaluate the actual skill-loading decision, not a hand-coded keyword classifier. Do not claim trigger accuracy merely because the cases exist.
- Exercise full reports on the five real pilots; include light/dark/narrow/wide, raw axe, focused behavior and packed consumers where available. Missing devices/AT remain a precise staged handoff.
- Release certification is a separate future task. Do not fetch or verify LQ-901 during component audits; it creates no finding or score penalty. Skill implementation, skill evaluation and component readiness are separate statuses.
