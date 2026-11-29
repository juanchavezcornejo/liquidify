import tempfile
import unittest
from pathlib import Path

from capture import write_json
from summarize_evals import summarize
from test_grade_metrics import cause, finding, make_review, row


class SummaryTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        write_json(self.root / "evaluation-plan.json", {"scope": "fixture judgment", "runtimes": ["codex"],
            "arms": ["with_skill"], "caseIds": ["a", "b"], "repeats": 1})

    def add(self, case, tp=1, fn=0, blockers=0, clean=False):
        p = self.root / "codex" / f"eval-{case}" / "with_skill/run-1"
        write_json(p / "run.json", {"status": "completed", "structuredOutput": True})
        write_json(p / "grading.json", {"expectations": [{"text": "Evidence checked", "passed": True, "evidence": "Reviewed receipt"}],
            "defectMetrics": {"truePositives": tp, "falsePositives": 0, "falseNegatives": fn,
                "blockerMisses": blockers, "seededCount": tp+fn, "cleanControl": clean}})

    def test_partial_perfect_results_remain_pending(self):
        self.add("a")
        g = summarize(self.root)["groups"][0]
        self.assertEqual(g["precision"], 1)
        self.assertEqual(g["focusedJudgmentGate"], "pending")
        self.assertEqual(len(g["pending"]), 1)

    def test_blocker_cannot_hide_in_perfect_recall(self):
        self.add("a", blockers=1)
        self.add("b", tp=0, clean=True)
        g = summarize(self.root)["groups"][0]
        self.assertEqual(g["recall"], 1)
        self.assertEqual(g["focusedJudgmentGate"], "fail")

    def test_empty_defect_denominator_is_not_perfect(self):
        for case in ("a", "b"):
            self.add(case, tp=0, clean=True)
        g = summarize(self.root)["groups"][0]
        self.assertIsNone(g["precision"])
        self.assertIsNone(g["recall"])
        self.assertEqual(g["focusedJudgmentGate"], "fail")

    def test_complete_legacy_review_cannot_certify_calibration(self):
        self.add("a")
        self.add("b", tp=0, clean=True)
        g = summarize(self.root)["groups"][0]
        self.assertEqual(g["detectionGate"], "pass")
        self.assertEqual(g["focusedJudgmentGate"], "pending")
        self.assertEqual(g["calibrationStatus"], "unassessed")
        self.assertIsNone(g["falseBlockers"])
        self.assertIsNone(g["severityAccuracy"])

    def calibrated(self, case, gold, findings, reviews):
        p = self.root / "codex" / f"eval-{case}" / "with_skill/run-1"
        grade, _, _, raw = make_review(self.root, gold, findings, reviews, case)
        write_json(p / "run.json", {"status": "completed", "structuredOutput": True})
        write_json(p / "grading.json", grade)
        (p / "outputs").mkdir()
        (p / "outputs/decision.json").write_bytes(raw)
        return p

    def test_calibrated_complete_review_passes(self):
        self.calibrated("a", [cause()], [finding()], [row(0, goldId="bounded")])
        self.calibrated("b", [], [], [])
        g = summarize(self.root)["groups"][0]
        self.assertEqual(g["focusedJudgmentGate"], "pass")
        self.assertEqual(g["calibratedRuns"], 2)
        self.assertEqual(g["severityAccuracy"], 1)

    def test_overblocking_cannot_hide_in_perfect_detection(self):
        self.calibrated("a", [cause()], [finding("high", True)], [row(0, goldId="bounded")])
        self.calibrated("b", [], [], [])
        g = summarize(self.root)["groups"][0]
        self.assertEqual(g["precision"], 1)
        self.assertEqual(g["recall"], 1)
        self.assertEqual(g["detectionGate"], "pass")
        self.assertEqual(g["calibrationGate"], "fail")
        self.assertEqual(g["focusedJudgmentGate"], "fail")
        self.assertEqual(g["falseBlockers"], 1)

    def test_mixed_legacy_and_calibrated_is_pending(self):
        self.calibrated("a", [cause()], [finding()], [row(0, goldId="bounded")])
        self.add("b", tp=0, clean=True)
        g = summarize(self.root)["groups"][0]
        self.assertEqual(g["calibrationStatus"], "partial")
        self.assertEqual(g["focusedJudgmentGate"], "pending")

    def test_changed_output_or_policy_invalidates_review(self):
        p = self.calibrated("a", [cause()], [finding()], [row(0, goldId="bounded")])
        self.calibrated("b", [], [], [])
        (p / "outputs/decision.json").write_text('{"findings": []}')
        g = summarize(self.root)["groups"][0]
        self.assertEqual(g["calibrationStatus"], "invalid")
        self.assertEqual(len(g["calibrationInvalid"]), 1)
        self.assertEqual(g["focusedJudgmentGate"], "pending")

    def test_invalid_arithmetic_not_accepted(self):
        self.add("a", tp=-1)
        self.add("b", tp=0, clean=True)
        g = summarize(self.root)["groups"][0]
        self.assertEqual(len(g["invalid"]), 1)
        self.assertEqual(g["focusedJudgmentGate"], "pending")

    def test_malformed_grade_remains_invalid(self):
        self.add("a")
        write_json(self.root / "codex/eval-a/with_skill/run-1/grading.json", None)
        self.add("b", tp=0, clean=True)
        g = summarize(self.root)["groups"][0]
        self.assertEqual(len(g["invalid"]), 1)
        self.assertEqual(g["focusedJudgmentGate"], "pending")
