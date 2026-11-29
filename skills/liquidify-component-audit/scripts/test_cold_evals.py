import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from run_cold_evals import public_cases, prompt


class ColdInputs(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.case = {"id": "opaque", "path": str(self.root), "component": "Button", "profile": "control",
                     "gold": [{"id": "secret-defect"}], "patches": ["secret-patch"], "seeded": True}

    @patch("run_cold_evals.identity", return_value={})
    def test_gold_cannot_enter_auditor_inputs(self, _):
        cases = public_cases({"cases": [self.case], "secret": "gold"})
        self.assertEqual(set(cases[0]), {"id", "evalId", "path", "component", "profile"})
        task = prompt(cases[0], Path("/frozen/skill"))
        self.assertNotIn("secret", task)
        self.assertNotIn("seeded", task)
        self.assertIn("run appropriate checks", task)
        self.assertIn("Do not change ./input", task)
        self.assertIn("complete production audit", task)

    @patch("run_cold_evals.identity", return_value={})
    def test_precollected_receipts_rejected(self, _):
        for name in ("audit-evidence", "gold-manifest.json", "audit-input.json", "skills", ".claude", ".agents", ".codex"):
            target = self.root / name
            target.write_text("hidden")
            with self.assertRaisesRegex(ValueError, "controller material"):
                public_cases({"cases": [self.case]})
            target.unlink()

    @patch("run_cold_evals.identity", return_value={})
    def test_duplicate_and_escaping_ids_rejected(self, _):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            public_cases({"cases": [self.case, self.case]})
        with self.assertRaisesRegex(ValueError, "safe directory"):
            public_cases({"cases": [{**self.case, "id": "../outside"}]})

    def test_nonrepository_fixture_rejected(self):
        with self.assertRaises(Exception):
            public_cases({"cases": [self.case]})

    @patch("run_cold_evals.identity", return_value={"files": [{"path": "docs/audit-2026-07.md"}]})
    def test_prior_audit_document_rejected(self, _):
        with self.assertRaisesRegex(ValueError, "prior audit"):
            public_cases({"cases": [self.case]})

    @patch("run_cold_evals.identity", return_value={})
    def test_evaluation_examples_do_not_restrict_component_inputs(self, _):
        for component, profile in (("Toggle", "control"), ("Stepper", "input"), ("Table", "collection")):
            with self.subTest(component=component):
                cases = public_cases({"cases": [{**self.case, "component": component, "profile": profile}]})
                self.assertEqual(cases[0]["component"], component)
                self.assertEqual(cases[0]["profile"], profile)
                self.assertIn(f"Liquidify {component}", prompt(cases[0], Path("/frozen/skill")))


if __name__ == "__main__":
    unittest.main()
