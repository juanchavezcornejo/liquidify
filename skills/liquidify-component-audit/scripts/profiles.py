"""Versioned scenario minima, provenance bindings and ranking compatibility.

These checks establish declared coverage and identity, not the truth of a test,
an N/A judgment, a support decision or an observed outcome.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

from capture import digest, read_json, within

SKILL = Path(__file__).resolve().parents[1]
PATH = SKILL / "references/profiles.json"
CACHE_NAMES = {"__pycache__", ".pytest_cache", ".mypy_cache", ".ruff_cache", ".DS_Store"}


def fingerprint(value):
    return digest(json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode())


def resolve_profile(component, profile_id=None, schema_version=3):
    path = PATH if schema_version >= 3 else SKILL / "references/profiles-v1.json"
    catalog = read_json(path)
    expected = catalog["componentProfiles"].get(component)
    selected = profile_id or expected
    if not selected:
        raise ValueError("Unknown component family; select --profile explicitly")
    if expected and selected != expected:
        raise ValueError(f"Component {component} requires profile {expected}, not {selected}")
    profile = next((p for p in catalog["profiles"] if p["id"] == selected), None)
    if profile is None:
        raise ValueError(f"Unknown profile: {selected}")
    scenarios = catalog["common"] + profile["scenarios"]
    if len({s["id"] for s in scenarios}) != len(scenarios):
        raise ValueError("Duplicate scenario in profile catalog")
    binding = {"id": selected, "version": profile["version"], "catalogVersion": catalog["version"],
               "catalogSha256": digest(path.read_bytes()), "sha256": fingerprint(scenarios)}
    return binding, scenarios


def skill_identity(root=SKILL):
    """Hash every packaged path and byte; exclude only named caches/bytecode."""
    root = Path(root)
    rows = []
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root)
        if any(part in CACHE_NAMES for part in rel.parts) or p.suffix in (".pyc", ".pyo"):
            continue
        if p.is_symlink():
            rows.append({"path": rel.as_posix(), "kind": "symlink", "sha256": digest(os.readlink(p).encode())})
        elif p.is_file():
            rows.append({"path": rel.as_posix(), "kind": "file", "sha256": digest(p.read_bytes())})
    return {"sha256": fingerprint(rows), "files": rows}


def required_scenarios(component, profile_id, environments, schema_version=3):
    _, scenarios = resolve_profile(component, profile_id, schema_version)
    result = []
    for scenario in scenarios:
        for environment in environments:
            result.append({"criterionId": scenario["criterionId"], "id": scenario["id"] + "@" + environment,
                           "profileScenarioId": scenario["id"], "environmentId": environment,
                           "description": scenario["description"]})
    return result


def active(requirement):
    return requirement.get("applicability", {}).get("applicable", True)


def profile_errors(report, verify_skill=True):
    if report.get("schemaVersion") not in (2, 3):
        return []
    errors = []
    try:
        expected, _ = resolve_profile(report["component"], report["profile"]["id"], report["schemaVersion"])
        if report["profile"] != expected:
            errors.append("Profile version/hash/catalog mismatch")
        environments = report["supportMatrix"]["environments"]
        if not environments or len(set(environments)) != len(environments):
            errors.append("Profile needs nonempty, unique environment IDs")
        requirements = {(c["id"], q["id"]): q for c in report["criteria"] for q in c["requirements"]}
        expected_keys = set()
        for q in required_scenarios(report["component"], report["profile"]["id"], environments, report["schemaVersion"]):
            key = (q["criterionId"], q["id"])
            expected_keys.add(key)
            actual = requirements.get(key)
            if actual is None:
                errors.append("Missing profile requirement: " + "/".join(key))
            elif any(actual.get(k) != q[k] for k in ("id", "profileScenarioId", "environmentId", "description")):
                errors.append("Changed profile requirement: " + "/".join(key))
        for key, q in requirements.items():
            if q.get("profileScenarioId") is not None and key not in expected_keys:
                errors.append("Unknown profile scenario binding: " + "/".join(key))
            applicability = q["applicability"]
            if not applicability["applicable"] and (not applicability["reviewed"] or not applicability["rationale"].strip()):
                errors.append("Scenario N/A needs reviewed rationale: " + "/".join(key))
            if report["status"] == "complete" and not applicability["reviewed"]:
                errors.append("Scenario applicability not reviewed: " + "/".join(key))
        for c in report["criteria"]:
            if c["applicable"] != any(active(q) for q in c["requirements"]):
                errors.append("Criterion/scenario applicability mismatch: " + c["id"])
            inactive = {q["id"] for q in c["requirements"] if not active(q)}
            if any(o["id"] in inactive for o in c["observations"]):
                errors.append("N/A scenario must retain requirement/rationale without an observation: " + c["id"])
        identity = report["skill"]
        files = identity["files"]
        paths = [f["path"] for f in files]
        if paths != sorted(set(paths)) or any(Path(p).is_absolute() or ".." in Path(p).parts for p in paths):
            errors.append("Invalid skill manifest paths/order")
        if identity["sha256"] != fingerprint(files):
            errors.append("Skill manifest hash mismatch")
        if verify_skill and identity != skill_identity():
            errors.append("Skill content identity differs from executing skill; use the captured skill snapshot for historical reports")
        needed = {"SKILL.md", "scripts/audit.py", "scripts/report.py", "scripts/profiles.py",
                  "references/criteria.json", "references/profiles.json", "references/report.schema.json"}
        if not needed <= set(paths):
            errors.append("Skill manifest missing required package files")
        by_path = {f["path"]: f for f in files}
        profile_paths = ["references/profiles.json"] + (["references/profiles-v1.json"] if report["schemaVersion"] == 2 else [])
        if not any(by_path.get(p, {}).get("sha256") == report["profile"]["catalogSha256"] for p in profile_paths):
            errors.append("Skill/profile catalog binding mismatch")
        rubric_paths = ["references/criteria.json"] + (["references/criteria-v1.json"] if report["schemaVersion"] == 2 else [])
        if not any(by_path.get(p, {}).get("sha256") == report["rubricSha256"] for p in rubric_paths):
            errors.append("Skill/rubric catalog binding mismatch")
    except (KeyError, TypeError, ValueError) as exc:
        errors.append(f"Malformed profile binding: {exc}")
    return errors


def policy_errors(report, base):
    if report.get("schemaVersion") not in (2, 3):
        return []
    if report.get("schemaVersion") == 3:
        return []  # Release-policy verification is explicitly deferred.
    policy = report["supportPolicy"]
    values = [policy[k] for k in ("id", "version", "sha256", "evidenceId")]
    if all(v is None for v in values):
        return ["Frozen support matrix requires bound policy evidence"] if report["supportMatrix"]["status"] == "frozen" else []
    if any(v is None for v in values):
        return ["Support policy binding must be fully resolved or fully unresolved"]
    evidence = next((e for e in report["evidence"] if e["id"] == policy["evidenceId"]), None)
    if evidence is None or evidence["sha256"] != policy["sha256"]:
        return ["Support policy evidence/hash mismatch"]
    path = Path(base) / evidence["path"]
    if not within(path, base) or not path.is_file():
        return ["Support policy evidence unavailable"]
    try:
        content = read_json(path)
        if digest(path.read_bytes()) != policy["sha256"]:
            return ["Support policy content hash mismatch"]
        if any(content.get(k) != policy[k] for k in ("id", "version")):
            return ["Support policy identity mismatch"]
        if content.get("status") != report["supportMatrix"]["status"] or content.get("environments") != report["supportMatrix"]["environments"]:
            return ["Support policy matrix mismatch"]
        if not isinstance(content.get("authority"), str) or not content["authority"].strip():
            return ["Support policy must identify its decision authority/source"]
    except (ValueError, TypeError, OSError, AttributeError):
        return ["Support policy evidence must be a policy JSON object"]
    return []


def ranking_fingerprints(report):
    applicability, requirements = [], []
    for c in sorted(report["criteria"], key=lambda x: x["id"]):
        applicability.append({"criterionId": c["id"], "applicable": c["applicable"]})
        for q in sorted(c["requirements"], key=lambda x: x["id"]):
            applicability.append({"criterionId": c["id"], "id": q["id"], "applicable": active(q)})
            requirements.append({"criterionId": c["id"], **{k: q[k] for k in ("id", "environmentId", "description", "profileScenarioId")}})
    return {"catalog": report["rubricSha256"], "profile": fingerprint(report["profile"]),
            "skill": report["skill"]["sha256"],
            "policy": fingerprint({"policy": "deferred" if report["schemaVersion"] == 3 else {k: report["supportPolicy"][k] for k in ("id", "version", "sha256")},
                                   "environments": report["supportMatrix"]["environments"]}),
            "applicability": fingerprint(applicability), "requiredScenarios": fingerprint(requirements)}


def eligibility(report, base, peers=()):
    """Validate all supplied reports before comparing; never accept caller thresholds."""
    from report import missing_requirements, score, validate
    reports = [(report, Path(base)), *[(r, Path(b)) for r, b in peers]]
    reasons, identities = [], []
    for index, (item, root) in enumerate(reports):
        label = "report" if index == 0 else f"comparison {index}"
        errors = validate(item, root)
        reasons.extend(f"{label}: {error}" for error in errors)
        if item.get("schemaVersion") not in (2, 3):
            reasons.append(f"{label}: legacy schema has no comparable profile/policy/skill binding")
            identities.append(None)
            continue
        if errors:
            identities.append(None)
            continue
        identities.append(ranking_fingerprints(item))
        if item["status"] != "complete":
            reasons.append(f"{label}: audit is not complete")
        if item["schemaVersion"] == 2 and (item["supportMatrix"]["status"] != "frozen" or item["supportPolicy"]["sha256"] is None):
            reasons.append(f"{label}: support policy is unresolved or provisional")
        if "unresolved" in item["supportMatrix"]["environments"]:
            reasons.append(f"{label}: required environments remain unresolved")
        for c in item["criteria"]:
            if not c["reviewed"]:
                reasons.append(f"{label}: applicability unreviewed: {c['id']}")
            observed = {o["id"]: o for o in c["observations"]}
            for q in c["requirements"]:
                if not q["applicability"]["reviewed"] or (active(q) and observed.get(q["id"], {}).get("state") not in ("pass", "fail")):
                    reasons.append(f"{label}: incomplete required scenario: {c['id']}/{q['id']}")
            if c["applicable"] and missing_requirements(c, item):
                reasons.append(f"{label}: missing required coverage: {c['id']}")
        from presentation import aspect_scores
        no_score = aspect_scores(item)["global"]["value"] is None if item["schemaVersion"] == 3 else score(item, "overall")["lower"] is None
        if no_score:
            reasons.append(f"{label}: no applicable overall score")
    if identities and identities[0] is not None:
        for index, identity in enumerate(identities[1:], 1):
            if identity is not None:
                for key in identities[0]:
                    if identity[key] != identities[0][key]:
                        reasons.append(f"comparison {index}: {key} fingerprint differs; numeric ranking is not comparable")
    reasons = list(dict.fromkeys(reasons))
    return {"eligible": not reasons, "scope": "comparison" if peers else "single-report prerequisites",
            "reasons": reasons, "fingerprints": identities,
            "blockingFindings": [[f["id"] for f in r.get("findings", []) if f.get("kind") == "confirmed defect" and f.get("blocking")] for r, _ in reports],
            "interpretation": "Eligibility verifies declared identity and full required coverage, not semantic truth or readiness. Compare only reports with matching fingerprints; blockers remain independent of numeric scores."}
