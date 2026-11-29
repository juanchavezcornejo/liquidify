# Scenario profiles and ranking eligibility

Use a versioned scenario profile before collecting evidence. `profiles.json` supplies common minima for all 44 scoring criteria plus family-specific scenarios. It does not add dimensions, change weights, or score by test count.

| Profile | Examples with built-in mappings | Additional focus |
| --- | --- | --- |
| `control` | Button | Native activation, polymorphism, refs and callback contracts |
| `input` | TextField, Slider | Ownership/reset, editing, direction and boundary keys |
| `overlay` | Dialog | Dismissal, focus, portal lifecycle, nested overlays and draft retention |
| `collection` | Table | Keyed identity, semantics, selection and representative scale |

Other exports require an explicit profile. The helper does not infer a family from a component name. A profile is a minimum starting point, not a claim that every scenario applies. Audit one public target; composition peers are fixtures. See [React procedures](react.md) and [composition recipes](composition.md).

```sh
python3 -B /absolute/skill/scripts/audit.py init Toggle \
  --profile control --environment source-types --environment chromium-local \
  --output /external/audit/report.json
```

The environment identifiers are auditor-selected labels, not predefined runtime versions or support promises. Record actual runtime, OS, browser, device and AT details in evidence in the environment evidence. Omission keeps the explicit `unresolved` environment and a provisional environment list; it cannot produce ranking eligibility.

Each minimum is instantiated for each declared environment so applicability cannot disappear through an omitted mapping. Review the `applicability` object on **every requirement**. A browser interaction in a TypeScript environment, or an unsupported feature, should retain its immutable requirement with `reviewed: true`, `applicable: false`, and a concrete rationale; remove that requirement's observation. This is an explicit reviewed mapping, not a request to execute browser procedures in Node. Keep the criterion applicable whenever any of its requirements remain applicable. Do not use criterion environment exclusions to erase profile minima.

For applicable requirements, record `reviewed: true`, `applicable: true`, an applicability rationale, and an observation bound to the generated requirement ID and environment. Missing observations and `not tested` observations stay unknown. A `complete` report can legitimately contain unknowns but must finish the applicability review and provide required AT handoffs. Completion is not readiness.

The generated requirement `id`, `profileScenarioId`, `environmentId` and `description` are immutable. Add target-specific scenarios with unique IDs and `profileScenarioId: null`; give them the same explicit applicability object. A missing/changed profile requirement is a validation error. A reviewed scenario N/A changes the applicability fingerprint; it cannot silently improve a comparison against a report with a different denominator.

## Provenance

Schema 3 binds the version 2.0.0 profile/catalog, resolved scenario hash, rubric hash and full skill manifest/hash. The manifest includes scripts, tests, templates and references, excluding named caches and Python bytecode. Keep the skill fixed during a run. Schema 1/2 reports retain archived catalogs and original scores; see [reporting](reporting.md) for historical rendering and validation.

LQ-901 is deferred: do not fetch it or require release-policy evidence. Keep `releasePolicy: deferred`, record actual environments and leave legacy `supportPolicy` fields unresolved. This does not lower scores or create findings. Do not confuse environment coverage with future release certification.

## Eligibility

```sh
python3 -B /absolute/skill/scripts/audit.py eligibility /external/a/report.json \
  --compare /external/b/report.json
```

Exit 0 means the declared group is eligible; exit 1 returns reasons. Without `--compare`, the command checks only one report's prerequisites and does not authorize comparisons with other reports. Every report must validate, be complete, resolve actual environments, review applicability, and have pass/fail evidence for every applicable required scenario. There is no selectable coverage threshold. A criterion with any failure counts as failed even if other scenarios are unresolved; its aspect remains Partial.

Compared reports must have equal catalog, profile, whole-skill, environment, applicability and required-scenario fingerprints. Different families, scenario sets, N/A decisions or actual environments do not silently rank. These checks establish comparable declared denominators and coverage; they cannot verify the truth of a test, appropriate N/A judgments, a support decision, severity reasoning or semantic completeness. Compare the evidence and remaining limitations before publishing a ranking. Blocking defects remain independent of numeric scores; ranking eligibility never clears a blocker.

Schema 2/3 confirmed defects require `severityRationale` and `blockingRationale`. Explain observed impact and the gate decision using evidence. Nonempty text is a structural requirement, not proof that the decision is correct.
