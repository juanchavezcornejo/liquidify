"""Regression tests for evidence integrity, score arithmetic and isolation."""
import copy
import io
import json
import os
import subprocess
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path

from capture import artifact, digest, identity, now, run, snapshot, unpack, verify, verify_artifact, write_json
from report import initialize, render, score, validate


class ReportTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.report = initialize("Button", schema_version=1)
        self.report["target"] = {"id": "candidate-1", "kind": "candidate", "sha256": "a" * 64, "provenance": "Test fixture"}
        (self.root / "receipt.txt").write_text("observed output")
        self.report["evidence"] = [{"id": "receipt", "path": "receipt.txt", "sha256": digest(b"observed output"), "targetId": "candidate-1", "targetSha256": "a" * 64, "capturedAt": now(), "kind": "test", "summary": "Focused result"}]

    def criterion(self, id):
        return next(c for c in self.report["criteria"] if c["id"] == id)

    def set_state(self, id, state):
        c = self.criterion(id)
        c["reviewed"] = True
        c["rationale"] = "Applicable supported behavior"
        c["observations"][0].update(state=state, note="Observed focused test", evidenceIds=["receipt"])

    def finding(self, id, blocking=False, severity="medium"):
        return {"id": "F-1", "kind": "confirmed defect", "severity": severity, "blocking": blocking,
                "title": "Reproducible mismatch", "criterionIds": [id], "evidenceIds": ["receipt"],
                "observed": "Actual output", "expected": "Required output", "reproduction": ["Run focused probe"],
                "owner": "library", "compatibility": "Preserve public API", "regression": "Repeat focused probe"}

    def complete_preserved_report(self):
        self.report["status"] = "complete"
        for c in self.report["criteria"]: c["reviewed"] = True
        original = artifact(self.root / "receipt.txt")
        write_json(self.root / "original.json", original)
        write_json(self.root / "preserved.json", verify_artifact(self.root / "original.json"))
        self.report["originals"] = [{"path": original["path"], "kind": "artifact", "sha256": original["sha256"], "head": None}]
        self.report["evidence"].append({**self.report["evidence"][0], "id": "preservation", "path": "preserved.json", "sha256": digest((self.root / "preserved.json").read_bytes()), "kind": "preservation"})
        self.report["preservation"] = {"verified": True, "evidenceIds": ["preservation"]}

    def manual(self, requirement="initial", environment="unresolved"):
        return {"criterionId": "accessibility.assistive", "requirementId": requirement, "environmentId": environment,
                "environment": "Resolve required browser/OS/AT and record actual versions before execution",
                "steps": ["Resolve scenario and starting focus", "Focus and activate with the required AT; capture spoken output"],
                "expected": "Supported name, role, state and focus sequence announced"}

    def assistive_requirements(self, requirements, environments):
        for c in self.report["criteria"]:
            c.update(reviewed=True, applicable=False, requirements=[], observations=[])
        self.report["supportMatrix"] = {"status": "frozen", "source": "Fixture matrix", "environments": environments}
        c = self.criterion("accessibility.assistive")
        c.update(applicable=True, requirements=requirements,
                 observations=[{"id": requirements[0]["id"], "environmentId": requirements[0]["environmentId"],
                                "scenario": "Required AT interaction", "state": "not tested", "note": "AT unavailable", "evidenceIds": []}])

    def test_initial_draft_valid_unknown(self):
        self.assertEqual(validate(self.report, self.root), [])
        s = score(self.report, "overall")
        self.assertEqual((s["lower"], s["upper"], s["coverage"], s["band"]), (0, 100, 0, "U"))

    def test_equal_dimensions_not_test_count(self):
        for c in self.report["criteria"]:
            if c["id"].startswith("api."):
                self.set_state(c["id"], "pass")
        self.assertAlmostEqual(score(self.report, "overall")["lower"], 10)
        c = self.criterion("api.callable")
        c["requirements"].append({**c["requirements"][0], "id": "another"})
        c["observations"].append({**c["observations"][0], "id": "another"})
        self.assertAlmostEqual(score(self.report, "overall")["lower"], 10)

    def test_fail_dominates_unknown_and_keeps_scenario_gap(self):
        self.set_state("api.callable", "fail")
        self.criterion("api.callable")["requirements"].append({"id": "missing", "environmentId": "unresolved", "description": "Other browser"})
        self.criterion("api.callable")["observations"].append({"id": "missing", "environmentId": "unresolved", "scenario": "Other browser", "state": "not tested", "note": "Unavailable", "evidenceIds": []})
        self.report["findings"] = [self.finding("api.callable")]
        self.assertEqual(validate(self.report, self.root), [])
        d = score(self.report, "overall")["dimensions"][0]
        self.assertEqual(d["upper"], 75)
        self.assertEqual(d["scenarios"], {"tested": 1, "total": 5})

    def test_na_reweights_and_all_na_is_null(self):
        for c in self.report["criteria"]:
            c.update(applicable=False, reviewed=True, rationale="Reviewed irrelevant capability", observations=[], requirements=[])
        self.assertIsNone(score(self.report, "overall")["lower"])
        self.assertEqual(score(self.report, "apple")["band"], "N/A")
        self.criterion("api.callable").update(applicable=True, requirements=[{"id": "one", "environmentId": "unresolved", "description": "Contract"}], observations=[{"id": "one", "environmentId": "unresolved", "scenario": "Contract", "state": "pass", "note": "Verified", "evidenceIds": ["receipt"]}])
        self.assertEqual(score(self.report, "overall")["lower"], 100)
        self.assertEqual(score(self.report, "overall")["dimensions"][0]["weight"], 1)

    def test_blocker_beats_high_score(self):
        self.set_state("api.callable", "fail")
        self.report["findings"] = [self.finding("api.callable", True, "high")]
        self.assertEqual(score(self.report, "overall")["band"], "C")
        self.assertEqual(score(self.report, "apple")["band"], "U")

    def test_missing_required_environment_earns_no_verified_points(self):
        self.report["supportMatrix"] = {"status": "frozen", "source": "Fixture matrix", "environments": ["light", "dark"]}
        for c in self.report["criteria"]:
            c.update(reviewed=True, applicable=False, requirements=[], observations=[])
        c = self.criterion("visual.themes")
        c.update(applicable=True, requirements=[{"id": "light", "environmentId": "light", "description": "Light theme"}],
                 observations=[{"id": "light", "environmentId": "light", "scenario": "Light theme", "state": "pass", "note": "Observed", "evidenceIds": ["receipt"]}])
        self.assertEqual(validate(self.report, self.root), [])
        s = score(self.report, "overall")
        self.assertEqual((s["lower"], s["upper"], s["band"]), (0, 100, "U"))
        self.assertIn("dark: Required environment has no scenarios", render(self.report))
        c["environmentExclusions"] = [{"environmentId": "dark", "reason": "Fixture-only reviewed exclusion"}]
        self.assertEqual(score(self.report, "overall")["lower"], 100)

    def test_missing_required_scenario_is_untested(self):
        self.set_state("api.callable", "pass")
        c = self.criterion("api.callable")
        c["requirements"].append({"id": "ref", "environmentId": "unresolved", "description": "Ref contract"})
        self.assertEqual(score(self.report, "overall")["lower"], 0)
        self.assertIn("Ref contract (missing observation)", render(self.report))

    def test_package_only_completion_and_manual_handoff(self):
        self.complete_preserved_report()
        self.assertTrue(any("manual handoff" in e for e in validate(self.report, self.root)))
        self.report["manualChecks"] = [self.manual()]
        self.assertEqual(validate(self.report, self.root), [])
        self.assertEqual(score(self.report, "overall")["band"], "U")
        self.report["originals"].append({"path": "/another-original", "kind": "artifact", "sha256": "c"*64, "head": None})
        self.assertTrue(any("every original" in e for e in validate(self.report, self.root)))

    def test_manual_handoff_covers_each_requirement_and_environment(self):
        self.complete_preserved_report()
        self.assistive_requirements([
            {"id": "name", "environmentId": "voiceover", "description": "Spoken name"},
            {"id": "focus", "environmentId": "voiceover", "description": "Focus order"},
            {"id": "activate", "environmentId": "nvda", "description": "Activation"}], ["voiceover", "nvda"])
        self.report["manualChecks"] = [self.manual("name", "voiceover")]
        errors = validate(self.report, self.root)
        self.assertTrue(any("manual handoff: accessibility.assistive/focus/voiceover" in e for e in errors))
        self.assertTrue(any("manual handoff: accessibility.assistive/activate/nvda" in e for e in errors))
        self.report["manualChecks"] += [self.manual("focus", "voiceover"), self.manual("activate", "nvda")]
        self.assertEqual(validate(self.report, self.root), [])
        self.assertIn("requirement `activate`, environment `nvda`", render(self.report))
        self.assertEqual(score(self.report, "overall")["band"], "U")
        self.report["manualChecks"][-1]["environmentId"] = "voiceover"
        self.assertTrue(any("not bound" in e for e in validate(self.report, self.root)))
        self.report["manualChecks"][-1] = self.manual("absent", "nvda")
        self.assertTrue(any("not bound" in e for e in validate(self.report, self.root)))
        self.report["manualChecks"][-1] = {**self.manual("activate", "nvda"), "criterionId": "api.callable"}
        self.assertTrue(any("not bound" in e for e in validate(self.report, self.root)))

    def test_manual_handoff_for_environment_without_selected_scenarios(self):
        self.complete_preserved_report()
        self.assistive_requirements([{"id": "name", "environmentId": "voiceover", "description": "Spoken name"}], ["voiceover", "nvda"])
        self.report["manualChecks"] = [self.manual("name", "voiceover")]
        self.assertTrue(any("environment:nvda/nvda" in e for e in validate(self.report, self.root)))
        self.report["manualChecks"].append(self.manual("environment:nvda", "nvda"))
        self.assertEqual(validate(self.report, self.root), [])
        self.assertEqual(score(self.report, "overall")["lower"], 0)
        self.assertIn("nvda: Required environment has no scenarios", render(self.report))

    def test_empty_provisional_matrix_cannot_hide_untested_requirements(self):
        self.complete_preserved_report()
        self.report["supportMatrix"]["environments"] = []
        self.report["manualChecks"] = [self.manual()]
        self.assertTrue(any("Unknown required environment" in e for e in validate(self.report, self.root)))
        self.assertEqual(score(self.report, "overall")["band"], "U")

    def test_evidence_hash_drift_rejected(self):
        (self.root / "receipt.txt").write_text("changed")
        self.assertTrue(any("hash mismatch" in e for e in validate(self.report, self.root)))

    def test_evidence_escape_rejected(self):
        self.report["evidence"][0]["path"] = "../escape"
        self.assertTrue(any("escapes" in e for e in validate(self.report, self.root)))

    def test_missing_evidence_rejected(self):
        self.set_state("api.callable", "pass")
        self.criterion("api.callable")["observations"][0]["evidenceIds"] = []
        self.assertTrue(any("needs evidence" in e for e in validate(self.report, self.root)))

    def test_mixed_artifacts_rejected(self):
        self.set_state("api.callable", "pass")
        self.report["evidence"][0]["targetId"] = "stale-package"
        self.assertTrue(any("Mixed target" in e for e in validate(self.report, self.root)))

    def test_reused_target_id_with_changed_digest_rejected(self):
        self.set_state("api.callable", "pass")
        self.report["target"]["sha256"] = "b" * 64
        self.assertTrue(any("Mixed target" in e for e in validate(self.report, self.root)))

    def test_empty_preservation_receipt_rejected(self):
        self.report["status"] = "complete"
        for c in self.report["criteria"]: c["reviewed"] = True
        write_json(self.root / "receipt.txt", {"verified": True, "headUnchanged": True})
        self.report["evidence"][0]["sha256"] = digest((self.root / "receipt.txt").read_bytes())
        self.report["preservation"] = {"verified": True, "evidenceIds": ["receipt"]}
        errors = validate(self.report, self.root)
        self.assertTrue(any("does not prove" in e for e in errors))

    def test_catalog_cannot_be_pruned(self):
        self.report["criteria"].pop()
        self.assertTrue(any("catalog" in e for e in validate(self.report, self.root)))

    def test_schema_rejects_malformed_and_extra_fields(self):
        self.report["criteria"][0]["applicable"] = "yes"
        self.report["secretScoreOverride"] = 100
        errors = validate(self.report, self.root)
        self.assertTrue(any("expected" in e for e in errors))
        self.assertTrue(any("unknown property" in e for e in errors))

    def test_apple_requires_reviewed_mapping(self):
        self.set_state("apple.purpose", "pass")
        self.assertTrue(any("mapping required" in e for e in validate(self.report, self.root)))

    def test_fail_requires_finding(self):
        self.set_state("api.callable", "fail")
        self.assertTrue(any("need confirmed" in e for e in validate(self.report, self.root)))

    def test_wcag_failure_cannot_be_demoted(self):
        self.set_state("accessibility.contrast", "fail")
        self.report["findings"] = [self.finding("accessibility.contrast", False, "low")]
        self.assertTrue(any("demoted" in e for e in validate(self.report, self.root)))

    def test_complete_requires_preservation_and_review(self):
        self.report["status"] = "complete"
        errors = validate(self.report, self.root)
        self.assertTrue(any("preservation" in e for e in errors))
        self.assertTrue(any("not reviewed" in e for e in errors))

    def test_score_tampering_rejected(self):
        self.report["scores"] = {"overall": 100, "apple": 100}
        self.assertTrue(any("score mismatch" in e for e in validate(self.report, self.root)))

    def test_markdown_includes_scores_gaps_and_evidence(self):
        text = render(self.report)
        self.assertIn("0.00–100.00/100", text)
        self.assertIn("[receipt](receipt.txt)", text)
        self.assertIn("Required environments and cases not yet selected", text)
        self.assertEqual(text, render(copy.deepcopy(self.report)))


class CaptureTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / "repo"
        self.repo.mkdir()
        subprocess.run(["git", "init", "-q", str(self.repo)], check=True)
        (self.repo / "tracked").write_text("original")
        subprocess.run(["git", "-C", str(self.repo), "add", "tracked"], check=True)
        subprocess.run(["git", "-C", str(self.repo), "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "fixture"], check=True)
        self.snap = self.root / "snapshot"

    def test_dirty_untracked_deleted_and_mode_identity(self):
        (self.repo / "tracked").unlink()
        (self.repo / "new").write_text("one")
        a = identity(self.repo)
        (self.repo / "new").write_text("two")
        b = identity(self.repo)
        self.assertNotEqual(a["sha256"], b["sha256"])
        snapshot(self.repo, self.snap)
        self.assertFalse((self.snap / "source/tracked").exists())
        self.assertEqual((self.snap / "source/new").read_text(), "two")
        self.assertTrue(verify(self.snap)["verified"])
        (self.repo / "new").chmod(0o755)
        self.assertFalse(verify(self.snap)["verified"])

    def test_output_inside_source_rejected(self):
        with self.assertRaises(ValueError):
            snapshot(self.repo, self.repo / "audit")

    def test_external_symlink_rejected(self):
        (self.repo / "escape").symlink_to(self.root / "outside")
        with self.assertRaises(ValueError):
            snapshot(self.repo, self.snap)

    def test_internal_symlink_is_independent(self):
        (self.repo / "link").symlink_to("tracked")
        snapshot(self.repo, self.snap)
        (self.snap / "source/tracked").write_text("copy")
        self.assertEqual((self.snap / "source/link").read_text(), "copy")
        self.assertEqual((self.repo / "tracked").read_text(), "original")

    def test_commands_write_only_copy_and_capture_failure(self):
        snapshot(self.repo, self.snap)
        result = run(self.snap, "failure", [sys.executable, "-c", "from pathlib import Path; Path('tracked').write_text('copy'); print('receipt'); raise SystemExit(7)"])
        self.assertEqual(result["exitCode"], 7)
        self.assertTrue(verify(self.snap)["verified"])
        self.assertEqual((self.snap / "evidence/failure/stdout.txt").read_text(), "receipt\n")
        self.assertFalse(result["inputsUnchanged"])

    def test_command_records_changed_candidate_and_added_probe(self):
        snapshot(self.repo, self.snap)
        (self.snap / "source/tracked").write_text("candidate")
        (self.snap / "source/probe.py").write_text("print('new probe')")
        result = run(self.snap, "probe", [sys.executable, "probe.py"], inputs=["probe.py"])
        self.assertNotEqual(result["capturedSourceSha256"], result["inputSha256"])
        self.assertTrue(result["inputsUnchanged"])
        manifest = json.loads((self.snap / "evidence/probe/inputs-before.json").read_text())
        self.assertIn("probe.py", [e["path"] for e in manifest["files"]])

    def test_unavailable_tool_and_timeout_are_recorded(self):
        snapshot(self.repo, self.snap)
        self.assertIsNotNone(run(self.snap, "missing", ["definitely-unavailable-audit-command"])["error"])
        self.assertTrue(run(self.snap, "timeout", [sys.executable, "-c", "import time; time.sleep(10)"], .1)["timedOut"])

    def test_run_id_traversal_rejected(self):
        snapshot(self.repo, self.snap)
        with self.assertRaises(ValueError):
            run(self.snap, "../../oops", [sys.executable, "--version"])

    def test_tar_traversal_links_and_duplicates_rejected(self):
        for name, kind in [("../escape", tarfile.REGTYPE), ("link", tarfile.SYMTYPE), ("file", tarfile.REGTYPE)]:
            p = self.root / "package.tgz"
            with tarfile.open(p, "w:gz") as archive:
                m = tarfile.TarInfo(name); m.type = kind; m.size = 1 if kind == tarfile.REGTYPE else 0
                archive.addfile(m, io.BytesIO(b"x") if m.size else None)
                if name == "file": archive.addfile(m, io.BytesIO(b"x"))
            with self.assertRaises(ValueError):
                unpack(p, self.root / "unpacked")

    def test_artifact_digest_tracks_bytes(self):
        first = artifact(self.repo / "tracked")["sha256"]
        (self.repo / "tracked").write_text("different")
        self.assertNotEqual(first, artifact(self.repo / "tracked")["sha256"])


if __name__ == "__main__":
    unittest.main()
