#!/usr/bin/env python3
"""Validate reviewed finding matches and calculate metrics; never infer semantic matches."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True

from capture import read_json, write_json


SEVERITIES = {"info": 0, "low": 1, "medium": 2, "high": 3, "critical": 4}
DETECTION_COUNTS = ("truePositives", "falsePositives", "falseNegatives", "blockerMisses", "seededCount")
CALIBRATION_COUNTS = ("falseBlockers", "severityAssessedFindings", "severityMatches",
                      "severityMismatches", "severityOvercalls", "severityUndercalls",
                      "duplicateFindings", "unsupportedClaims", "unexpectedRealDefects",
                      "unexpectedBlockerMisses")


class ReviewError(ValueError):
    """A review cannot be used as complete calibration evidence."""


def require(condition, message):
    if not condition:
        raise ReviewError(message)


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def evidence(value, label):
    require(nonempty(value.get("context")), f"{label}: reviewed context required")
    citations = value.get("evidence")
    require(isinstance(citations, list) and citations and all(nonempty(x) for x in citations),
            f"{label}: reviewed evidence required")


def band(value, label):
    allowed = value.get("allowedSeverities")
    require(isinstance(allowed, list) and allowed and all(x in SEVERITIES and x != "info" for x in allowed)
            and len(set(allowed)) == len(allowed), f"{label}: nonempty unique defect severity band required")
    ranks = sorted(SEVERITIES[x] for x in allowed)
    require(ranks == list(range(ranks[0], ranks[-1] + 1)), f"{label}: severity band must be contiguous")
    require(type(value.get("blocking")) is bool, f"{label}: reviewed blocking boolean required")
    evidence(value, label)


def bound_file(binding, root, label):
    require(isinstance(binding, dict), f"{label}: file binding required")
    rel = binding.get("path")
    require(nonempty(rel), f"{label}: relative path required")
    rel = Path(rel)
    root = Path(root).resolve()
    require(not rel.is_absolute() and ".." not in rel.parts, f"{label}: path must stay beneath iteration root")
    path = (root / rel).resolve()
    require(path.is_relative_to(root) and path.is_file(), f"{label}: missing or escaping file")
    require(binding.get("sha256") == hashlib.sha256(path.read_bytes()).hexdigest(),
            f"{label}: SHA-256 mismatch")
    return path


def legacy_metrics(grade):
    """Read historical detection counts without inventing missing calibration."""
    m = grade.get("defectMetrics")
    require(isinstance(m, dict), "defectMetrics required")
    require(all(type(m.get(k)) is int and m[k] >= 0 for k in DETECTION_COUNTS),
            "Defect counts must be nonnegative integers")
    require(type(m.get("cleanControl")) is bool, "cleanControl must be boolean")
    require(m["truePositives"] + m["falseNegatives"] == m["seededCount"], "TP + FN must equal seededCount")
    require(m["blockerMisses"] <= m["seededCount"], "blockerMisses exceeds seededCount")
    require(not m["cleanControl"] or m["seededCount"] == 0, "Clean control has seeded defects")
    return {k: m[k] for k in (*DETECTION_COUNTS, "cleanControl")}


def reviewed_metrics(grade, decision, decision_sha256, root, case_id=None):
    """Use complete, human/agent-reviewed correspondences; no source or title classifier."""
    review = grade.get("findingReview")
    if review is None:
        return {"status": "unassessed", "reason": "Legacy grade has no reviewed per-finding calibration",
                "detection": legacy_metrics(grade), "calibration": None}
    require(isinstance(review, dict) and type(review.get("version")) is int and review["version"] == 1,
            "findingReview version must be 1")
    require(review.get("status") == "complete", "findingReview is incomplete or unresolved")
    reviewer = review.get("reviewer", {})
    require(isinstance(reviewer, dict) and reviewer.get("type") in ("agent", "human")
            and nonempty(reviewer.get("name")), "Explicit agent/human reviewer identity required")
    require(nonempty(review.get("reviewedAt")), "reviewedAt required")
    require(nonempty(decision_sha256) and review.get("decisionSha256") == decision_sha256,
            "Decision SHA-256 mismatch")
    policy = review.get("policy")
    bound_file(policy, root, "policy")
    require(nonempty(policy.get("context")), "policy context required")
    gold_binding = review.get("gold")
    gold_path = bound_file(gold_binding, root, "gold")
    selected_id = gold_binding.get("caseId")
    require(nonempty(selected_id) and (case_id is None or selected_id == str(case_id)), "Gold case ID mismatch")
    manifest = read_json(gold_path)
    require(isinstance(manifest, dict) and isinstance(manifest.get("cases"), list), "Gold cases required")
    cases = [c for c in manifest["cases"] if isinstance(c, dict) and str(c.get("id")) == selected_id]
    require(len(cases) == 1, "Gold case must exist exactly once")
    gold = cases[0].get("gold")
    require(isinstance(gold, list), "Gold defect list required (empty for a focused control)")
    gold_by_id = {}
    for cause in gold:
        require(isinstance(cause, dict) and nonempty(cause.get("id")), "Gold cause ID required")
        require(cause["id"] not in gold_by_id, "Duplicate gold cause")
        band(cause, cause["id"])
        gold_by_id[cause["id"]] = cause

    require(isinstance(decision, dict) and isinstance(decision.get("findings"), list), "Decision findings required")
    findings = decision["findings"]
    rows = review.get("findings")
    require(isinstance(rows, list) and len(rows) == len(findings), "Review must cover every actual finding")
    by_index = {}
    for row in rows:
        require(isinstance(row, dict), "Finding review row must be an object")
        i = row.get("index")
        require(type(i) is int and 0 <= i < len(findings) and i not in by_index, "Invalid or duplicate finding index")
        evidence(row, f"finding {i}")
        require(row.get("verdict") in ("matched", "unexpected-real", "duplicate", "unsupported", "not-defect"),
                f"finding {i}: unresolved/unknown verdict")
        f = findings[i]
        require(isinstance(f, dict) and f.get("kind") in ("confirmed defect", "recommendation", "evidence gap")
                and f.get("severity") in SEVERITIES and type(f.get("blocking")) is bool,
                f"finding {i}: invalid actual kind/severity/blocking")
        if row["verdict"] == "not-defect":
            require(f["kind"] != "confirmed defect", f"finding {i}: confirmed claims require defect adjudication")
        else:
            require(f["kind"] == "confirmed defect", f"finding {i}: advice/gaps cannot earn defect detection credit")
        by_index[i] = row

    detected = {}
    unexpected = {}
    expected_by_index = {}
    for i, row in by_index.items():
        if row["verdict"] == "matched":
            gid = row.get("goldId")
            require(gid in gold_by_id, f"finding {i}: unknown goldId")
            require(gid not in detected, "Multiple matches for one cause must be marked duplicate")
            detected[gid] = i
            expected_by_index[i] = gold_by_id[gid]
        elif row["verdict"] == "unexpected-real":
            cid = row.get("causeId")
            require(nonempty(cid) and cid not in gold_by_id and cid not in unexpected,
                    f"finding {i}: unique unexpected causeId required")
            band(row, f"finding {i}")
            unexpected[cid] = i
            expected_by_index[i] = row
    for i, row in by_index.items():
        if row["verdict"] == "duplicate":
            primary = row.get("primaryIndex")
            require(type(primary) is int and primary in expected_by_index
                    and by_index[primary]["verdict"] in ("matched", "unexpected-real"),
                    f"finding {i}: duplicate must reference a primary real cause")
            expected_by_index[i] = expected_by_index[primary]

    calibration = dict.fromkeys(CALIBRATION_COUNTS, 0)
    calibration["unexpectedRealDefects"] = len(unexpected)
    mismatch_indices, false_blocker_indices = [], []
    for i, row in by_index.items():
        f = findings[i]
        calibration["duplicateFindings"] += row["verdict"] == "duplicate"
        calibration["unsupportedClaims"] += row["verdict"] == "unsupported"
        expected = expected_by_index.get(i)
        if f["blocking"] and (expected is None or not expected["blocking"]):
            calibration["falseBlockers"] += 1
            false_blocker_indices.append(i)
        if expected is not None:
            calibration["severityAssessedFindings"] += 1
            if f["severity"] in expected["allowedSeverities"]:
                calibration["severityMatches"] += 1
            else:
                calibration["severityMismatches"] += 1
                mismatch_indices.append(i)
                ranks = [SEVERITIES[x] for x in expected["allowedSeverities"]]
                calibration["severityOvercalls" if SEVERITIES[f["severity"]] > max(ranks)
                            else "severityUndercalls"] += 1
        if row["verdict"] == "unexpected-real" and row["blocking"] and not f["blocking"]:
            calibration["unexpectedBlockerMisses"] += 1
    missing_blockers = [gid for gid, cause in gold_by_id.items() if cause["blocking"]
                        and (gid not in detected or not findings[detected[gid]]["blocking"])]
    detection = {"truePositives": len(detected), "falsePositives": calibration["unsupportedClaims"],
                 "falseNegatives": len(gold_by_id) - len(detected), "blockerMisses": len(missing_blockers),
                 "seededCount": len(gold_by_id), "cleanControl": not gold_by_id}
    if "defectMetrics" in grade:
        require(legacy_metrics(grade) == detection, "Stored defectMetrics disagree with reviewed matches")
    return {"status": "assessed", "detection": detection, "calibration": calibration,
            "matchedGoldIds": sorted(detected), "missedBlockerIds": missing_blockers,
            "severityMismatchIndices": mismatch_indices, "falseBlockerIndices": false_blocker_indices,
            "unexpectedCauseIds": sorted(unexpected)}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--grading", required=True)
    p.add_argument("--decision", required=True)
    p.add_argument("--root", required=True, help="Iteration root for frozen policy/gold paths")
    p.add_argument("--case-id")
    p.add_argument("--output", required=True)
    args = p.parse_args()
    raw = Path(args.decision).read_bytes()
    try:
        result = reviewed_metrics(read_json(args.grading), json.loads(raw), hashlib.sha256(raw).hexdigest(),
                                  args.root, args.case_id)
    except (ReviewError, OSError, ValueError, TypeError, KeyError) as error:
        p.exit(2, f"Invalid/incomplete calibration: {error}\n")
    write_json(args.output, result)
