#!/usr/bin/env python3
"""Summarize reviewed evaluation runs without treating missing work as a pass."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True

from capture import read_json, write_json
from grade_metrics import CALIBRATION_COUNTS, DETECTION_COUNTS, ReviewError, legacy_metrics, reviewed_metrics


def summarize(workspace):
    root = Path(workspace)
    plan = read_json(root / "evaluation-plan.json")
    result = {"scope": plan["scope"], "phase": plan.get("phase", "unspecified"),
              "suite": plan.get("suite", "unspecified"), "claimLevel": plan.get("claimLevel", "unspecified"), "groups": [],
              "certification": "Separate production pilots, runtime parity and human acceptance are required"}
    for runtime in plan["runtimes"]:
        for arm in plan.get("arms", ["with_skill", "baseline"]):
            group = {"runtime": runtime, "arm": arm, "expectedRuns": len(plan["caseIds"]) * plan["repeats"],
                     "reviewedRuns": 0, "pending": [], "invalid": [], "truePositives": 0,
                     "falsePositives": 0, "falseNegatives": 0, "blockerMisses": 0,
                     "cleanControls": 0, "cleanControlFalsePositives": 0, "failedAssertions": 0,
                     "calibratedRuns": 0, "calibrationPending": [], "calibrationInvalid": []}
            calibration_totals = dict.fromkeys(CALIBRATION_COUNTS, 0)
            for case in plan["caseIds"]:
                for repeat in range(1, plan["repeats"] + 1):
                    rel = Path(runtime) / f"eval-{case}" / arm / f"run-{repeat}"
                    run = root / rel
                    try:
                        meta = read_json(run / "run.json")
                        if meta["status"] != "completed" or meta["structuredOutput"] is not True:
                            group["invalid"].append({"run": str(rel), "reason": meta["status"]})
                            continue
                        grade = read_json(run / "grading.json")
                        if not isinstance(grade, dict):
                            raise ReviewError("Grading must be a JSON object")
                    except FileNotFoundError:
                        group["pending"].append(str(rel))
                        continue
                    except (ValueError, TypeError, KeyError) as error:
                        group["invalid"].append({"run": str(rel), "reason": str(error)})
                        continue
                    try:
                        expectations = grade["expectations"]
                        if (not isinstance(expectations, list) or not expectations
                                or any(not isinstance(x, dict) or type(x.get("passed")) is not bool
                                       or not x.get("text") or not x.get("evidence") for x in expectations)):
                            raise ReviewError("Viewer expectations require text, passed and evidence")
                        if "findingReview" not in grade:
                            m = legacy_metrics(grade)
                            group["calibrationPending"].append({"run": str(rel), "reason": "Legacy calibration unassessed"})
                        else:
                            raw = (run / "outputs/decision.json").read_bytes()
                            reviewed = reviewed_metrics(grade, json.loads(raw), hashlib.sha256(raw).hexdigest(), root, case)
                            m = reviewed["detection"]
                            group["calibratedRuns"] += 1
                            for key in CALIBRATION_COUNTS:
                                calibration_totals[key] += reviewed["calibration"][key]
                    except (ReviewError, OSError, ValueError, TypeError, KeyError) as error:
                        group["invalid"].append({"run": str(rel), "reason": str(error)})
                        if "findingReview" in grade:
                            group["calibrationInvalid"].append({"run": str(rel), "reason": str(error)})
                        continue
                    group["reviewedRuns"] += 1
                    for k in DETECTION_COUNTS[:-1]:
                        group[k] += m[k]
                    group["failedAssertions"] += sum(not x["passed"] for x in expectations)
                    if m["cleanControl"]:
                        group["cleanControls"] += 1
                        group["cleanControlFalsePositives"] += m["falsePositives"]
            tp, fp, fn = (group[k] for k in ("truePositives", "falsePositives", "falseNegatives"))
            group["precision"] = tp / (tp + fp) if tp + fp else None
            group["recall"] = tp / (tp + fn) if tp + fn else None
            complete = group["reviewedRuns"] == group["expectedRuns"] and not group["invalid"] and not group["pending"]
            group["detectionGate"] = ("pending" if not complete else "pass" if (
                group["precision"] is not None and group["precision"] >= .95
                and group["recall"] is not None and group["recall"] >= .90
                and group["blockerMisses"] == 0 and group["cleanControlFalsePositives"] == 0
                and group["failedAssertions"] == 0) else "fail")
            calibrated = complete and group["calibratedRuns"] == group["expectedRuns"]
            group["calibrationStatus"] = ("invalid" if group["calibrationInvalid"] else "assessed" if calibrated
                                          else "partial" if group["calibratedRuns"] else "unassessed")
            group.update({k: v if group["calibratedRuns"] else None for k, v in calibration_totals.items()})
            assessed = calibration_totals["severityAssessedFindings"]
            group["severityAccuracy"] = calibration_totals["severityMatches"] / assessed if assessed else None
            group["calibrationGate"] = ("pending" if not calibrated else "pass" if all(
                calibration_totals[k] == 0 for k in ("falseBlockers", "severityMismatches", "duplicateFindings",
                                                     "unexpectedBlockerMisses")) else "fail")
            # Preserve known historical failures, while unassessed legacy success cannot certify calibration.
            group["focusedJudgmentGate"] = ("fail" if "fail" in (group["detectionGate"], group["calibrationGate"])
                                             else "pass" if group["detectionGate"] == group["calibrationGate"] == "pass"
                                             else "pending")
            result["groups"].append(group)
    return result


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("workspace")
    p.add_argument("--output", required=True)
    a = p.parse_args()
    write_json(a.output, summarize(a.workspace))
