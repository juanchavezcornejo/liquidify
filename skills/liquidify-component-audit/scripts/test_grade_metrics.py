import copy
import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from capture import write_json
from grade_metrics import ReviewError, reviewed_metrics


def finding(severity="medium", blocking=False, kind="confirmed defect"):
    return {"kind": kind, "severity": severity, "blocking": blocking, "title": "Reviewed actual finding"}


def cause(id="bounded", allowed=("medium",), blocking=False):
    return {"id": id, "allowedSeverities": list(allowed), "blocking": blocking,
            "context": "Reviewed supported scenario and demonstrated workaround",
            "evidence": ["fixture/source.ts:10 and actual receipt observation"]}


def row(index, verdict="matched", **fields):
    return {"index": index, "verdict": verdict, "context": "Semantic review of actual source and trace",
            "evidence": ["decision finding and source/receipt reviewed"], **fields}


def make_review(root, gold, findings, rows, case_id="case"):
    policy = root / "frozen-policy.md"
    policy.write_text("Frozen policy: bounded behavior is medium; observed input loss is high/blocking.\n")
    manifest = root / f"gold-{case_id}.json"
    write_json(manifest, {"cases": [{"id": case_id, "gold": gold}]})
    decision = {"component": "Fixture", "findings": findings}
    raw = (json.dumps(decision, indent=2) + "\n").encode()
    digest = hashlib.sha256(raw).hexdigest()
    grade = {"expectations": [{"text": "Reviewed evidence", "passed": True, "evidence": "Actual source and receipt"}],
             "findingReview": {"version": 1, "status": "complete", "reviewer": {"type": "agent", "name": "test reviewer"},
                               "reviewedAt": "2026-11-24T00:00:00Z", "decisionSha256": digest,
                               "policy": {"path": policy.name, "sha256": hashlib.sha256(policy.read_bytes()).hexdigest(),
                                          "context": "Scenario-specific severity/blocking policy"},
                               "gold": {"path": manifest.name, "sha256": hashlib.sha256(manifest.read_bytes()).hexdigest(),
                                        "caseId": case_id}, "findings": rows}}
    return grade, decision, digest, raw


class CalibrationTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def evaluate(self, gold, findings, rows):
        grade, decision, sha, _ = make_review(self.root, gold, findings, rows)
        return reviewed_metrics(grade, decision, sha, self.root)

    def test_detection_is_independent_of_overblocking_and_severity(self):
        m = self.evaluate([cause()], [finding("high", True)], [row(0, goldId="bounded")])
        self.assertEqual(m["detection"], {"truePositives": 1, "falsePositives": 0, "falseNegatives": 0,
                                          "blockerMisses": 0, "seededCount": 1, "cleanControl": False})
        self.assertEqual(m["calibration"]["falseBlockers"], 1)
        self.assertEqual(m["calibration"]["severityMismatches"], 1)
        self.assertEqual(m["calibration"]["severityOvercalls"], 1)

    def test_blocker_misses_include_undercall_and_absent_defect(self):
        m = self.evaluate([cause("loss", ("high",), True), cause("absent", ("high",), True)],
                          [finding("medium")], [row(0, goldId="loss")])
        self.assertEqual(m["detection"]["truePositives"], 1)
        self.assertEqual(m["detection"]["falseNegatives"], 1)
        self.assertEqual(m["detection"]["blockerMisses"], 2)
        self.assertEqual(m["calibration"]["severityUndercalls"], 1)

    def test_blocking_and_severity_can_differ_under_reviewed_policy(self):
        m = self.evaluate([cause("aa", ("medium",), True)], [finding("medium", True)], [row(0, goldId="aa")])
        self.assertEqual(m["detection"]["blockerMisses"], 0)
        self.assertEqual(m["calibration"]["falseBlockers"], 0)
        self.assertEqual(m["calibration"]["severityMatches"], 1)

    def test_duplicate_does_not_inflate_detection_or_false_positives(self):
        m = self.evaluate([cause()], [finding(), finding()],
                          [row(0, goldId="bounded"), row(1, "duplicate", primaryIndex=0)])
        self.assertEqual(m["detection"]["truePositives"], 1)
        self.assertEqual(m["detection"]["falsePositives"], 0)
        self.assertEqual(m["calibration"]["duplicateFindings"], 1)

    def test_unsupported_claim_and_false_blocker_are_separate(self):
        m = self.evaluate([], [finding("high", True)], [row(0, "unsupported")])
        self.assertTrue(m["detection"]["cleanControl"])
        self.assertEqual(m["detection"]["falsePositives"], 1)
        self.assertEqual(m["calibration"]["unsupportedClaims"], 1)
        self.assertEqual(m["calibration"]["falseBlockers"], 1)
        self.assertEqual(m["calibration"]["severityAssessedFindings"], 0)

    def test_unexpected_real_defect_is_separate_and_calibrated(self):
        extra = row(0, "unexpected-real", causeId="other", allowedSeverities=["low", "medium"], blocking=False)
        m = self.evaluate([], [finding("medium")], [extra])
        self.assertEqual(m["detection"]["falsePositives"], 0)
        self.assertEqual(m["detection"]["truePositives"], 0)
        self.assertEqual(m["calibration"]["unexpectedRealDefects"], 1)
        self.assertEqual(m["calibration"]["severityMatches"], 1)

    def test_unexpected_blocker_miss_is_not_hidden(self):
        m = self.evaluate([], [finding("high")], [row(0, "unexpected-real", causeId="loss",
                                                      allowedSeverities=["high"], blocking=True)])
        self.assertEqual(m["calibration"]["unexpectedBlockerMisses"], 1)

    def test_advice_does_not_count_as_defect_but_cannot_false_block(self):
        m = self.evaluate([], [finding("low", True, "recommendation")], [row(0, "not-defect")])
        self.assertEqual(m["detection"]["falsePositives"], 0)
        self.assertEqual(m["calibration"]["falseBlockers"], 1)

    def test_empty_control_is_assessed_not_perfect_severity(self):
        m = self.evaluate([], [], [])
        self.assertEqual(m["status"], "assessed")
        self.assertEqual(m["calibration"]["severityAssessedFindings"], 0)

    def test_legacy_remains_unassessed(self):
        m = reviewed_metrics({"defectMetrics": {"truePositives": 1, "falsePositives": 0, "falseNegatives": 0,
                                                "blockerMisses": 0, "seededCount": 1, "cleanControl": False}},
                             None, None, self.root)
        self.assertEqual(m["status"], "unassessed")
        self.assertIsNone(m["calibration"])

    def test_invalid_or_incomplete_reviews_rejected(self):
        base, decision, sha, _ = make_review(self.root, [cause()], [finding()], [row(0, goldId="bounded")])
        mutations = [
            lambda r: r.update(version=True),
            lambda r: r.update(status="pending"),
            lambda r: r.update(findings=[]),
            lambda r: r["findings"].append(copy.deepcopy(r["findings"][0])),
            lambda r: r["findings"][0].update(index=True),
            lambda r: r["findings"][0].update(goldId="absent"),
            lambda r: r["findings"][0].update(verdict="unresolved"),
            lambda r: r["findings"][0].update(evidence=[]),
            lambda r: r["findings"][0].update(context=""),
            lambda r: r["findings"][0].update(verdict="not-defect"),
            lambda r: r["findings"][0].update(verdict="duplicate", primaryIndex=0),
            lambda r: r.update(decisionSha256="0" * 64),
            lambda r: r["policy"].update(sha256="0" * 64),
            lambda r: r["policy"].update(path="../outside.md"),
            lambda r: r["gold"].update(sha256="0" * 64),
            lambda r: r["gold"].update(caseId="wrong"),
            lambda r: r.update(reviewer={"name": "anonymous"}),
        ]
        for mutation in mutations:
            with self.subTest(mutation=mutation):
                grade = copy.deepcopy(base)
                mutation(grade["findingReview"])
                with self.assertRaises(ReviewError):
                    reviewed_metrics(grade, decision, sha, self.root)

    def test_multiple_matches_require_explicit_deduplication(self):
        with self.assertRaisesRegex(ReviewError, "duplicate"):
            self.evaluate([cause()], [finding(), finding()], [row(0, goldId="bounded"), row(1, goldId="bounded")])

    def test_recommendation_cannot_claim_detection_credit(self):
        with self.assertRaisesRegex(ReviewError, "cannot earn"):
            self.evaluate([cause()], [finding(kind="recommendation")], [row(0, goldId="bounded")])

    def test_gold_needs_context_and_real_band(self):
        for invalid in [[], ["medium", "critical"], ["info"], ["medium", "medium"]]:
            with self.subTest(band=invalid), self.assertRaises(ReviewError):
                self.evaluate([cause(allowed=invalid)], [finding()], [row(0, goldId="bounded")])
        for key in ("context", "evidence", "blocking"):
            bad = cause()
            del bad[key]
            with self.subTest(missing=key), self.assertRaises(ReviewError):
                self.evaluate([bad], [finding()], [row(0, goldId="bounded")])

    def test_stored_detection_counts_must_agree(self):
        grade, decision, sha, _ = make_review(self.root, [cause()], [finding()], [row(0, goldId="bounded")])
        grade["defectMetrics"] = {"truePositives": 0, "falsePositives": 0, "falseNegatives": 1,
                                  "blockerMisses": 0, "seededCount": 1, "cleanControl": False}
        with self.assertRaisesRegex(ReviewError, "disagree"):
            reviewed_metrics(grade, decision, sha, self.root)

    def test_symlink_policy_escape_rejected(self):
        grade, decision, sha, _ = make_review(self.root, [], [], [])
        with tempfile.TemporaryDirectory() as outside:
            external = Path(outside) / "policy.md"
            external.write_text("external")
            (self.root / "escape.md").symlink_to(external)
            grade["findingReview"]["policy"].update(path="escape.md", sha256=hashlib.sha256(external.read_bytes()).hexdigest())
            with self.assertRaisesRegex(ReviewError, "escaping"):
                reviewed_metrics(grade, decision, sha, self.root)

    def test_wrong_case_binding_rejected(self):
        grade, decision, sha, _ = make_review(self.root, [], [], [])
        with self.assertRaisesRegex(ReviewError, "case ID mismatch"):
            reviewed_metrics(grade, decision, sha, self.root, "another-case")

    def test_changed_frozen_gold_or_policy_invalidates_binding(self):
        for binding in ("gold", "policy"):
            grade, decision, sha, _ = make_review(self.root, [], [], [])
            p = self.root / grade["findingReview"][binding]["path"]
            p.write_text(p.read_text() + "\n")
            with self.subTest(binding=binding), self.assertRaisesRegex(ReviewError, "SHA-256 mismatch"):
                reviewed_metrics(grade, decision, sha, self.root)


if __name__ == "__main__":
    unittest.main()
