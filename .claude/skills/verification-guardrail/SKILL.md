# verification-guardrail

## Purpose
Produce a falsifiable PR description. Most of the falsifiability load is carried by the `conventional_commit.py` and `mutation_probe.py` hooks — this skill covers what they cannot enforce mechanically.

## PR description checklist

### 1. Spec link
- Link to the `spec.md` for the changed component (or "N/A — spec-only change")
- Link to the Notion ticket

### 2. ADR pointers
- If the change touches a decision that has an ADR, cite it
- If the change introduces a new non-obvious decision without an ADR, flag that an ADR should be written

### 3. Evidence of falsifiability
- Commit log showing mutation-probe insertion → removal
- Quote the `Mutation-Probe:` trailer one-liner
- If no test file was touched, state "No test files touched — mutation probe N/A"

### 4. Visual diff summary
- Table of platform × viewport cells with pass/fail per cell
- Any manual acceptance of refraction artefacts

### 5. Cost report
- Estimated or actual token spend for the session
- Model tier used and justification if not the default Sonnet

## Non-falsifiable PRs
A PR that cannot answer any of the above is not ready to ship. The `commit-msg` hook denies non-conventional commit messages, and `mutation_probe.py` denies commits touching test files without a `Mutation-Probe:` trailer. This skill fills the gap: structural completeness that hooks cannot check.

## Expected output
A PR description that a reviewer can verify or refute in under 10 minutes. If the reviewer cannot determine what was tested, the PR is not falsifiable.
