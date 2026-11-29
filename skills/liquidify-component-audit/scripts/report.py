"""Fixed-catalog scoring, semantic validation and Markdown rendering."""
from __future__ import annotations

import json
import re
from pathlib import Path

from capture import digest, now, read_json, within
from schema_check import check
from profiles import active, eligibility, profile_errors, policy_errors, required_scenarios, resolve_profile, skill_identity

SKILL = Path(__file__).resolve().parents[1]
CATALOG_PATH = SKILL / "references/criteria.json"
CATALOG = read_json(CATALOG_PATH)
STATES = ("pass", "fail", "not tested")


def initialize(component, profile=None, environments=None, schema_version=3):
    catalog_path = CATALOG_PATH if schema_version >= 3 else SKILL / "references/criteria-v1.json"
    catalog = read_json(catalog_path)
    report = {"schemaVersion": 1, "rubricVersion": catalog["version"],
            "rubricSha256": digest(catalog_path.read_bytes()), "createdAt": now(), "status": "draft",
            "component": component, "target": {"id": "unresolved", "kind": "source", "sha256": None, "provenance": "Unresolved"},
            "supportMatrix": {"status": "provisional", "source": "LQ-901 not yet confirmed", "environments": ["unresolved"]},
            "originals": [], "preservation": {"verified": False, "evidenceIds": []}, "evidence": [], "sourceMappings": [],
            "criteria": [{"id": c["id"], "reviewed": False, "applicable": True, "rationale": "Pending applicability review",
                          "environmentExclusions": [], "requirements": [{"id": "initial", "environmentId": "unresolved", "description": "Select required scenarios"}],
                          "observations": [{"id": "initial", "environmentId": "unresolved", "scenario": "Required environments and cases not yet selected",
                                            "state": "not tested", "note": "No observation collected", "evidenceIds": []}]}
                         for c in catalog["criteria"]],
            "findings": [], "manualChecks": [], "limitations": ["Draft; no component readiness assessment yet"]}
    if schema_version == 1:
        return report
    if schema_version not in (2, 3):
        raise ValueError("Unsupported schema version")
    environments = list(environments) if environments is not None else ["unresolved"]
    if not environments or len(set(environments)) != len(environments) or any(not e.strip() or "@" in e for e in environments):
        raise ValueError("Choose nonempty, unique environment IDs without @")
    binding, _ = resolve_profile(component, profile, schema_version)
    report.update(schemaVersion=schema_version, profile=binding, skill=skill_identity(),
                  supportPolicy={"id": None, "version": None, "sha256": None, "evidenceId": None})
    if schema_version == 3:
        report.update(releasePolicy="deferred", accessibilityReviews=[], conventionMappings=[])
        report["supportMatrix"]["source"] = "Observed audit environments; release policy deferred"
    report["supportMatrix"]["environments"] = environments
    requirements = required_scenarios(component, binding["id"], environments, schema_version)
    for c in report["criteria"]:
        c["requirements"] = [{k: v for k, v in q.items() if k != "criterionId"} |
                             {"applicability": {"reviewed": False, "applicable": True, "rationale": "Pending scenario/environment applicability review"}}
                             for q in requirements if q["criterionId"] == c["id"]]
        c["observations"] = [{"id": q["id"], "environmentId": q["environmentId"], "scenario": q["description"],
                              "state": "not tested", "note": "Required profile scenario; no observation collected", "evidenceIds": []}
                             for q in c["requirements"]]
    return report


def missing_requirements(c, report=None):
    observed = {o["id"] for o in c["observations"]}
    missing = [r for r in c["requirements"] if active(r) and r["id"] not in observed]
    if report:
        covered = {r["environmentId"] for r in c["requirements"]} | {x["environmentId"] for x in c["environmentExclusions"]}
        missing += [{"id": f"environment:{e}", "environmentId": e, "description": "Required environment has no scenarios or reviewed exclusion"}
                    for e in report["supportMatrix"]["environments"] if e not in covered]
    return missing


def criterion_state(c, report=None):
    if not c["applicable"]:
        return "not applicable"
    states = [o["state"] for o in c["observations"]]
    if "fail" in states:
        return "fail"
    if not states or "not tested" in states or missing_requirements(c, report) or any(
            not q.get("applicability", {}).get("reviewed", True) for q in c["requirements"]):
        return "not tested"
    return "pass"


def catalog_for(report):
    return read_json(CATALOG_PATH if report["schemaVersion"] >= 3 else SKILL / "references/criteria-v1.json")


def score(report, lens):
    if report["schemaVersion"] == 3:
        from presentation import aspect_scores
        result = aspect_scores(report)
        return result if lens == "overall" else next(a for a in result["aspects"] if a["id"] == "apple")
    catalog = catalog_for(report)
    definitions = [c for c in catalog["criteria"] if c["lens"] == lens]
    ids = {c["id"] for c in definitions}
    criteria = [c for c in report["criteria"] if c["id"] in ids]
    lookup = {c["id"]: c for c in criteria}
    dimensions = catalog["dimensions" if lens == "overall" else "appleDimensions"]
    rows = []
    for dimension in dimensions:
        selected = [lookup[c["id"]] for c in definitions if c["dimension"] == dimension]
        counts = {s: 0 for s in (*STATES, "not applicable")}
        for c in selected:
            counts[criterion_state(c, report)] += 1
        n = sum(counts[s] for s in STATES)
        observations = [o for c in selected if c["applicable"] for o in c["observations"]]
        rows.append({"dimension": dimension, "counts": counts, "lower": 100 * counts["pass"] / n if n else None,
                     "upper": 100 * (counts["pass"] + counts["not tested"]) / n if n else None,
                     "coverage": 100 * (counts["pass"] + counts["fail"]) / n if n else None,
                     "scenarios": {"tested": sum(o["state"] != "not tested" for o in observations), "total": len(observations) + sum(len(missing_requirements(c, report)) for c in selected if c["applicable"])}})
    active = [r for r in rows if r["lower"] is not None]
    for row in rows:
        row["weight"] = 1 / len(active) if row in active else 0
    blocker = any(f["kind"] == "confirmed defect" and f["blocking"] and set(f["criterionIds"]) & ids for f in report["findings"])
    unknown = bool(profile_errors(report, verify_skill=False)) or report["status"] == "draft" or report["supportMatrix"]["status"] != "frozen" or any(
        not c["reviewed"] or (c["applicable"] and (missing_requirements(c, report) or any(o["state"] == "not tested" for o in c["observations"]))) for c in criteria)
    if report.get("schemaVersion", 1) >= 2:
        unknown = unknown or report["supportPolicy"]["sha256"] is None or "unresolved" in report["supportMatrix"]["environments"] or any(
            not q["applicability"]["reviewed"] for c in criteria for q in c["requirements"])
    failures = any(criterion_state(c, report) == "fail" for c in criteria)
    band = "C" if blocker else "U" if unknown else "B" if failures else "A"
    if not active:
        band = "N/A"
    return {"lower": sum(r["lower"] for r in active) / len(active) if active else None,
            "upper": sum(r["upper"] for r in active) / len(active) if active else None,
            "coverage": sum(r["coverage"] for r in active) / len(active) if active else None,
            "band": band, "dimensions": rows}


def validate(report, base, verify_skill=True):
    if not isinstance(report, dict):
        return ["Report must be an object"]
    schema = {1: "report-v1.schema.json", 2: "report-v2.schema.json", 3: "report.schema.json"}.get(report.get("schemaVersion"), "report.schema.json")
    errors = check(report, read_json(SKILL / "references" / schema))
    if errors:
        return errors
    def require(ok, message):
        if not ok:
            errors.append(message)
    required = set(read_json(SKILL / "references" / schema)["required"])
    require(isinstance(report, dict), "Report must be an object")
    if not isinstance(report, dict):
        return errors
    require(required <= report.keys(), "Missing report fields: " + ", ".join(sorted(required - report.keys())))
    if not required <= report.keys():
        return errors
    require(report["schemaVersion"] in (1, 2, 3), "Unsupported schema version")
    catalog_path = CATALOG_PATH if report["schemaVersion"] >= 3 else SKILL / "references/criteria-v1.json"
    catalog = read_json(catalog_path)
    require(report["rubricVersion"] == catalog["version"] and report["rubricSha256"] == digest(catalog_path.read_bytes()), "Rubric identity mismatch")
    require(report["status"] in ("draft", "complete"), "Invalid report status")
    require(isinstance(report["component"], str) and bool(report["component"].strip()), "Component required")
    def nonempty(value):
        return isinstance(value, str) and bool(value.strip())
    def sha(value):
        return isinstance(value, str) and bool(re.fullmatch(r"[a-f0-9]{64}", value))
    try:
        target = report["target"]
        require(nonempty(target["id"]) and target["kind"] in ("source", "candidate", "supplied"), "Invalid target identity")
        require(target["sha256"] is None or sha(target["sha256"]), "Invalid target digest")
        require(nonempty(target["provenance"]), "Target provenance required")
        matrix = report["supportMatrix"]
        require(matrix["status"] in ("provisional", "frozen") and nonempty(matrix["source"]), "Support policy required")
        require(isinstance(matrix["environments"], list), "Environments must be a list")
        if matrix["status"] == "frozen":
            require(bool(matrix["environments"]), "Frozen matrix cannot be empty")
        errors += profile_errors(report, verify_skill)
        errors += policy_errors(report, base)
        evidence = {}
        for e in report["evidence"]:
            require(nonempty(e["id"]) and e["id"] not in evidence, "Duplicate/empty evidence ID")
            evidence[e["id"]] = e
            require(nonempty(e["summary"]) and nonempty(e["capturedAt"]) and nonempty(e["kind"]), f"Evidence metadata missing: {e['id']}")
            p = Path(base) / e["path"]
            require(not Path(e["path"]).is_absolute() and within(p, base), f"Evidence path escapes report: {e['id']}")
            if not within(p, base):
                continue
            require(p.is_file(), f"Missing evidence file: {e['id']}")
            if p.is_file():
                require(sha(e["sha256"]) and digest(p.read_bytes()) == e["sha256"], f"Evidence hash mismatch: {e['id']}")
        defs = {c["id"]: c for c in catalog["criteria"]}
        ids = [c["id"] for c in report["criteria"]]
        require(len(ids) == len(set(ids)) and set(ids) == set(defs), "Criterion catalog incomplete, duplicated or changed")
        failed = set()
        for c in report["criteria"]:
            require(type(c["reviewed"]) is bool and type(c["applicable"]) is bool, f"Invalid applicability: {c['id']}")
            require(nonempty(c["rationale"]), f"Missing applicability rationale: {c['id']}")
            require((bool(c["observations"]) if c["applicable"] else not c["observations"]) if report["schemaVersion"] == 1 else (c["applicable"] or not c["observations"]), f"Invalid scenario list: {c['id']}")
            require(bool(c["requirements"]) if c["applicable"] or report["schemaVersion"] >= 2 else not c["requirements"], f"Invalid requirements: {c['id']}")
            requirement_ids = {r["id"]: r for r in c["requirements"]}
            require(len(requirement_ids) == len(c["requirements"]), f"Duplicate requirement: {c['id']}")
            require(all(r["environmentId"] in matrix["environments"] for r in c["requirements"] + c["environmentExclusions"]), f"Unknown required environment: {c['id']}")
            require(not ({r["environmentId"] for r in c["requirements"]} & {r["environmentId"] for r in c["environmentExclusions"]}), f"Environment both required and excluded: {c['id']}")
            require(len({o["id"] for o in c["observations"]}) == len(c["observations"]), f"Duplicate scenario ID: {c['id']}")
            if report["status"] == "complete":
                require(c["reviewed"], f"Applicability not reviewed: {c['id']}")
            for o in c["observations"]:
                require(o["id"] in requirement_ids and requirement_ids.get(o["id"], {}).get("environmentId") == o["environmentId"], f"Observation not bound to requirement/environment: {c['id']}")
                require(o["state"] in STATES and nonempty(o["id"]) and nonempty(o["scenario"]) and nonempty(o["note"]), f"Invalid observation: {c['id']}")
                require(isinstance(o["evidenceIds"], list) and all(e in evidence for e in o["evidenceIds"]), f"Unknown evidence reference: {c['id']}")
                if o["state"] in ("pass", "fail"):
                    require(sha(target["sha256"]), f"Observation needs resolved target digest: {c['id']}")
                    require(bool(o["evidenceIds"]), f"Observed state needs evidence: {c['id']}")
                    require(all(evidence[e].get("targetId") == target["id"] and evidence[e].get("targetSha256") == target["sha256"] for e in o["evidenceIds"] if e in evidence), f"Mixed target identities: {c['id']}")
                if o["state"] == "fail":
                    failed.add(c["id"])
        mappings = set()
        for mapping in report["sourceMappings"]:
            require(mapping["criterionId"] in defs, "Unknown source-mapping criterion")
            require(mapping["relationship"] in ("direct", "related") and mapping["reviewed"] is True, "Unreviewed Apple mapping")
            require(mapping["url"].startswith("https://developer.apple.com/") and all(nonempty(mapping[k]) for k in ("section", "adaptation")), "Apple mapping requires primary URL, section and adaptation")
            e = evidence.get(mapping["evidenceId"])
            require(e is not None and sha(mapping["sourceSha256"]) and e["sha256"] == mapping["sourceSha256"], "Apple source hash/evidence mismatch")
            mappings.add(mapping["criterionId"])
        for c in report["criteria"]:
            if c["id"].startswith(("apple.", "swiftui.")) and criterion_state(c) in ("pass", "fail"):
                require(c["id"] in mappings, f"Reviewed Apple mapping required: {c['id']}")
        covered = set()
        finding_ids = set()
        for f in report["findings"]:
            require(f["id"] not in finding_ids and nonempty(f["id"]), "Duplicate/empty finding ID")
            finding_ids.add(f["id"])
            require(f["kind"] in ("confirmed defect", "recommendation", "evidence gap"), "Invalid finding kind")
            require(f["severity"] in ("critical", "high", "medium", "low", "info") and type(f["blocking"]) is bool, "Invalid finding severity/blocking")
            require(bool(f["criterionIds"]) and set(f["criterionIds"]) <= set(defs), "Invalid finding criteria")
            require(set(f["evidenceIds"]) <= evidence.keys(), "Invalid finding evidence")
            require(all(nonempty(f[k]) for k in ("title", "observed", "expected", "owner", "compatibility", "regression")), "Incomplete finding")
            require(isinstance(f["reproduction"], list) and bool(f["reproduction"]) and all(nonempty(s) for s in f["reproduction"]), "Reproduction steps required")
            if f["kind"] == "confirmed defect":
                if report["schemaVersion"] >= 2:
                    require(nonempty(f.get("severityRationale")) and nonempty(f.get("blockingRationale")), "Confirmed defect needs severity and blocking rationales")
                require(bool(f["evidenceIds"]) and bool(set(f["criterionIds"]) & failed), "Defect needs a failed criterion and evidence")
                require(all(evidence[e].get("targetId") == target["id"] and evidence[e].get("targetSha256") == target["sha256"] for e in f["evidenceIds"] if e in evidence), "Defect mixes target identities")
                covered.update(f["criterionIds"])
                if f["severity"] in ("critical", "high") or any(defs.get(k, {}).get("blockingOnFail") for k in f["criterionIds"]):
                    require(f["blocking"], "Required blocker was demoted")
            else:
                require(not f["blocking"], "Advice/gaps cannot be confirmed blockers")
        require(failed <= covered, "Failed criteria need confirmed findings: " + ", ".join(sorted(failed - covered)))
        manual_bindings = set()
        required_bindings = {(c["id"], r["id"], r["environmentId"])
                             for c in report["criteria"] if c["applicable"]
                             for r in c["requirements"] + missing_requirements(c, report) if active(r)}
        for manual in report["manualChecks"]:
            require(nonempty(manual["environment"]) and nonempty(manual["expected"]) and bool(manual["steps"])
                    and all(nonempty(step) for step in manual["steps"]), "Incomplete manual procedure")
            binding = (manual["criterionId"], manual["requirementId"], manual["environmentId"])
            require(binding in required_bindings, "Manual handoff not bound to requirement/environment: " + "/".join(binding))
            require(binding not in manual_bindings, "Duplicate manual handoff: " + "/".join(binding))
            manual_bindings.add(binding)
        preservation = report["preservation"]
        require(type(preservation["verified"]) is bool and set(preservation["evidenceIds"]) <= evidence.keys(), "Invalid preservation evidence")
        if report["status"] == "complete":
            require(preservation["verified"] and bool(preservation["evidenceIds"]), "Complete audit needs preservation verification")
            require(bool(report["originals"]), "Complete audit needs original input identities")
            for c in report["criteria"]:
                if c["id"] == "accessibility.assistive" and c["applicable"]:
                    unresolved = missing_requirements(c, report) + [o for o in c["observations"] if o["state"] == "not tested"]
                    for r in unresolved:
                        binding = (c["id"], r["id"], r["environmentId"])
                        require(binding in manual_bindings, "Untested assistive technology needs a manual handoff: " + "/".join(binding))
            verified_originals = set()
            for eid in preservation["evidenceIds"]:
                if eid in evidence and within(Path(base) / evidence[eid]["path"], base):
                    receipt = read_json(Path(base) / evidence[eid]["path"])
                    valid = receipt.get("verified") is True and sha(receipt.get("expectedSha256")) and receipt.get("expectedSha256") == receipt.get("actualSha256") and receipt.get("headUnchanged") is True and receipt.get("changedPaths") == [] and nonempty(receipt.get("source"))
                    require(valid, "Preservation receipt does not prove unchanged source")
                    for original in report["originals"]:
                        if valid and receipt["source"] == original["path"] and receipt["expectedSha256"] == original["sha256"]:
                            if original["kind"] == "repository":
                                require(nonempty(original["head"]) and receipt.get("expectedHead") == original["head"] and receipt.get("actualHead") == original["head"], "Preservation HEAD identity mismatch")
                            verified_originals.add(original["path"])
            require(verified_originals == {o["path"] for o in report["originals"]}, "Preservation receipts must cover every original input")
        if report["schemaVersion"] == 3:
            from presentation import review_errors
            errors += review_errors(report)
        if "scores" in report and not errors:
            require(report["scores"] == {lens: score(report, lens) for lens in ("overall", "apple")}, "Stored score mismatch")
    except (KeyError, TypeError, ValueError, OSError, AttributeError) as exc:
        errors.append(f"Malformed report: {exc}")
    return errors


def render(report):
    if report["schemaVersion"] == 3:
        from presentation import render_markdown
        return render_markdown(report)
    def esc(s):
        return str(s).replace("|", "\\|").replace("\n", " ")
    def number(n):
        return "N/A" if n is None else f"{n:.2f}"
    lines = [f"# {esc(report['component'])} component audit", "", f"Status: {report['status']} · Rubric {report['rubricVersion']} · {report['createdAt']}", "",
             f"Target: `{report['target']['id']}` ({report['target']['kind']}), SHA-256 `{report['target']['sha256']}`.", "",
             f"Provenance: {report['target']['provenance']}", "", f"Support matrix: **{report['supportMatrix']['status']}** — {report['supportMatrix']['source']}", "",
             "Required environments: " + ", ".join(report["supportMatrix"]["environments"]), ""]
    if report.get("schemaVersion", 1) >= 2:
        lines += [f"Profile: `{report['profile']['id']}` v{report['profile']['version']} · SHA-256 `{report['profile']['sha256']}`.", "",
                  f"Skill content: `{report['skill']['sha256']}`. Support policy: `{report['supportPolicy']['id']}` / `{report['supportPolicy']['sha256']}`.", "",
                  "Numeric ranking requires the eligibility command with every compared report. Complete required coverage and matching catalog/profile/skill/policy/applicability/scenario fingerprints are mandatory; validation alone is not semantic approval.", ""]
    for lens in ("overall", "apple"):
        result = score(report, lens)
        lines += [f"## {lens.title()}", "", f"**{number(result['lower'])}–{number(result['upper'])}/100** · coverage **{number(result['coverage'])}%** · band **{result['band']}**", "",
                  "| Dimension | Weight | Lower–upper | Coverage | P/F/U/NA | Scenarios tested/total |", "| --- | ---: | ---: | ---: | --- | ---: |"]
        for r in result["dimensions"]:
            counts = "/".join(str(r["counts"][s]) for s in (*STATES, "not applicable"))
            lines.append(f"| {r['dimension']} | {100*r['weight']:.2f}% | {number(r['lower'])}–{number(r['upper'])} | {number(r['coverage'])}% | {counts} | {r['scenarios']['tested']}/{r['scenarios']['total']} |")
        lines += [""]
    for kind in ("confirmed defect", "evidence gap", "recommendation"):
        lines += [f"## {kind.title()}s", ""]
        selected = [f for f in report["findings"] if f["kind"] == kind]
        if not selected:
            lines += ["None recorded.", ""]
        for f in selected:
            lines += [f"### {f['id']}: {f['title']}", "", f"{f['severity']} · blocking: {f['blocking']} · owner: {f['owner']}", "",
                      f"Observed: {f['observed']}", "", f"Expected: {f['expected']}", "", "Reproduction:", ""]
            lines += [f"{i}. {s}" for i, s in enumerate(f["reproduction"], 1)]
            lines += ["", f"Compatibility: {f['compatibility']}", "", f"Regression verification: {f['regression']}", "",
                      f"Criteria: {', '.join(f['criterionIds'])}. Evidence: {', '.join(f['evidenceIds'])}.", ""]
            if report.get("schemaVersion", 1) >= 2 and f["kind"] == "confirmed defect":
                lines += [f"Severity rationale: {f.get('severityRationale', 'Unresolved')}", "",
                          f"Blocking rationale: {f.get('blockingRationale', 'Unresolved')}", ""]
    lines += ["## Criteria and observations", ""]
    for c in report["criteria"]:
        lines += [f"### {c['id']} — {criterion_state(c, report)}", "", c["rationale"], ""]
        for o in c["observations"]:
            lines += [f"- **{o['state']}** {o['scenario']}: {o['note']} (evidence: {', '.join(o['evidenceIds']) or 'none'})"]
        if report.get("schemaVersion", 1) >= 2:
            for q in c["requirements"]:
                if not active(q):
                    lines += [f"- **not applicable** `{q['id']}` ({q['environmentId']}): {q['applicability']['rationale']} · reviewed: {q['applicability']['reviewed']}"]
        if c["applicable"]:
            for missing in missing_requirements(c, report):
                lines += [f"- **not tested** {missing['environmentId']}: {missing['description']} (missing observation)"]
        for exclusion in c["environmentExclusions"]:
            lines += [f"- Environment excluded: {exclusion['environmentId']} — {exclusion['reason']}"]
        lines += [""]
    lines += ["## Manual handoff", ""]
    for c in report["manualChecks"]:
        lines += [f"- {c['environment']} — criterion `{c['criterionId']}`, requirement `{c['requirementId']}`, environment `{c['environmentId']}`"]
        lines += [f"  {i}. {step}" for i, step in enumerate(c["steps"], 1)]
        lines += [f"  Expected: {c['expected']}"]
    lines += ["", "## Evidence", ""]
    for e in report["evidence"]:
        lines += [f"- [{e['id']}]({e['path']}) — {e['summary']} · SHA-256 `{e['sha256']}`"]
    lines += ["", "## Apple mappings", ""]
    for m in report["sourceMappings"]:
        lines += [f"- {m['criterionId']}: [{m['section']}]({m['url']}) ({m['relationship']}); {m['adaptation']} · source `{m['sourceSha256']}`"]
    lines += ["", "## Limitations", ""] + ["- " + x for x in report["limitations"]]
    lines += ["", f"Original-source preservation verified: {report['preservation']['verified']}", "", "The score interval is unresolved potential, not confidence. Scores do not override blocking failures.", ""]
    return "\n".join(lines)
