"""Regression tests for schema2 minima, provenance and comparable coverage.

All 'complete' reports below are synthetic helper fixtures, not component audits.
"""
import copy
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from capture import artifact, digest, now, verify_artifact, write_json
from profiles import SKILL, eligibility, fingerprint, resolve_profile, skill_identity
from report import initialize as initialize_current, render, score, validate
from capture import read_json
CATALOG = read_json(SKILL / "references/criteria-v1.json")

def initialize(component, profile=None, environments=None, schema_version=2):
    return initialize_current(component, profile, environments, schema_version)


class ProfileTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def fixture(self, component="Button", profile=None, folder="report", schema_version=2):
        root = self.root / folder
        root.mkdir()
        report = initialize(component, profile, ["fixture-environment"], schema_version)
        report["target"] = {"id": "synthetic-target", "kind": "candidate", "sha256": "a" * 64, "provenance": "Synthetic helper test only"}
        def evidence(id, name, content):
            path = root / name
            path.write_text(content)
            report["evidence"].append({"id": id, "path": name, "sha256": digest(path.read_bytes()),
                                       "targetId": report["target"]["id"], "targetSha256": report["target"]["sha256"],
                                       "capturedAt": now(), "kind": "synthetic-test", "summary": "Synthetic helper receipt; no component claim"})
        evidence("observed", "observed.txt", "Synthetic observation")
        policy = {"id": "fixture-policy", "version": "1", "status": "frozen", "environments": ["fixture-environment"], "authority": "Unit-test fixture; not LQ-901"}
        evidence("policy", "policy.json", json.dumps(policy))
        report["supportMatrix"] = {"status": "frozen", "source": "Unit-test policy", "environments": policy["environments"]}
        report["supportPolicy"] = {"id": policy["id"], "version": policy["version"], "sha256": report["evidence"][-1]["sha256"], "evidenceId": "policy"}
        for c in report["criteria"]:
            c.update(reviewed=True, rationale="Synthetic applicable scenario")
            for q in c["requirements"]:
                q["applicability"].update(reviewed=True, rationale="Synthetic applicable environment")
            for o in c["observations"]:
                o.update(state="pass", note="Synthetic observation only", evidenceIds=["observed"])
            if c["id"].startswith(("apple.", "swiftui.")):
                report["sourceMappings"].append({"criterionId": c["id"], "url": "https://developer.apple.com/design/human-interface-guidelines/buttons", "sourceSha256": report["evidence"][0]["sha256"], "section": "Synthetic mapping", "relationship": "direct", "adaptation": "Helper fixture", "evidenceId": "observed", "reviewed": True})
        identity = artifact(root / "observed.txt")
        write_json(root / "identity.json", identity)
        receipt = verify_artifact(root / "identity.json")
        evidence("preservation", "preserved.json", json.dumps(receipt))
        report["originals"] = [{"path": identity["path"], "kind": "artifact", "sha256": identity["sha256"], "head": None}]
        report["preservation"] = {"verified": True, "evidenceIds": ["preservation"]}
        report["status"] = "complete"
        return report, root

    def test_default_profiles_cover_unchanged_catalog(self):
        ids = {c["id"] for c in CATALOG["criteria"]}
        self.assertEqual(len(ids), 41)
        for component, profile in [("Button", "control"), ("TextField", "input"), ("Dialog", "overlay"), ("Slider", "input"), ("Table", "collection")]:
            r = initialize(component)
            self.assertEqual(r["schemaVersion"], 2)
            self.assertEqual(r["profile"]["id"], profile)
            self.assertEqual({c["id"] for c in r["criteria"]}, ids)
            self.assertTrue(all(c["requirements"] for c in r["criteria"]))
            self.assertEqual(validate(r, self.root), [])
            self.assertEqual(score(r, "overall")["band"], "U")

    def test_unknown_component_needs_explicit_family(self):
        with self.assertRaisesRegex(ValueError, "--profile"):
            initialize("Toggle")
        self.assertEqual(initialize("Toggle", "control")["profile"]["id"], "control")
        with self.assertRaisesRegex(ValueError, "requires profile"):
            initialize("Button", "overlay")

    def test_cli_initializes_explicit_environments_and_refuses_unknown_family(self):
        helper = SKILL / "scripts/audit.py"
        path = self.root / "draft.json"
        result = subprocess.run([sys.executable, "-B", str(helper), "init", "Stepper", "--profile", "input", "--environment", "types", "--environment", "browser", "--output", str(path)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        r = json.loads(path.read_text())
        self.assertEqual(r["supportMatrix"]["environments"], ["types", "browser"])
        self.assertTrue(all({q["environmentId"] for q in c["requirements"]} == {"types", "browser"} for c in r["criteria"]))
        result = subprocess.run([sys.executable, "-B", str(helper), "init", "Unknown", "--output", str(self.root / "missing.json")], capture_output=True, text=True)
        self.assertEqual(result.returncode, 1)
        self.assertFalse((self.root / "missing.json").exists())

    def test_omitted_minimum_cannot_be_hidden_by_removing_observation(self):
        r, root = self.fixture()
        c = r["criteria"][0]
        c["requirements"].clear()
        c["observations"].clear()
        c["applicable"] = False
        self.assertTrue(any("Missing profile requirement" in x for x in validate(r, root)))
        self.assertFalse(eligibility(r, root)["eligible"])
        self.assertEqual(score(r, "overall")["band"], "U")

    def test_changed_profile_description_or_hash_rejected(self):
        r, root = self.fixture()
        r["criteria"][0]["requirements"][0]["description"] = "Only inspect happy path"
        self.assertTrue(any("Changed profile requirement" in x for x in validate(r, root)))
        r["profile"]["sha256"] = "b" * 64
        self.assertTrue(any("Profile version/hash" in x for x in validate(r, root)))

    def test_missing_observation_is_valid_unknown_and_not_rankable(self):
        r, root = self.fixture()
        r["criteria"][0]["observations"].clear()
        self.assertEqual(validate(r, root), [])
        self.assertEqual(score(r, "overall")["band"], "U")
        self.assertLess(score(r, "overall")["coverage"], 100)
        result = eligibility(r, root)
        self.assertFalse(result["eligible"])
        self.assertTrue(any("incomplete required scenario" in x for x in result["reasons"]))

    def test_na_keeps_minimum_requires_review_and_changes_comparison(self):
        first, root = self.fixture()
        second = copy.deepcopy(first)
        c = second["criteria"][0]
        c["applicable"] = False
        c["observations"].clear()
        for q in c["requirements"]:
            q["applicability"].update(applicable=False, reviewed=False, rationale="No runtime procedure in this synthetic environment")
        self.assertTrue(any("Scenario N/A needs reviewed" in x for x in validate(second, root)))
        for q in c["requirements"]:
            q["applicability"]["reviewed"] = True
        self.assertEqual(validate(second, root), [])
        self.assertIn("No runtime procedure", render(second))
        result = eligibility(first, root, [(second, root)])
        self.assertFalse(result["eligible"])
        self.assertTrue(any("applicability fingerprint differs" in x for x in result["reasons"]))
        c["requirements"][0]["applicability"]["rationale"] = " "
        self.assertTrue(validate(second, root))

    def test_na_cannot_keep_pass_observation_or_hide_active_criterion(self):
        r, root = self.fixture()
        r["criteria"][0]["requirements"][0]["applicability"]["applicable"] = False
        self.assertTrue(any("N/A scenario" in x for x in validate(r, root)))
        r["criteria"][1]["applicable"] = False
        self.assertTrue(any("Criterion/scenario applicability mismatch" in x for x in validate(r, root)))

    def test_complete_matching_reports_rank_but_cross_family_does_not(self):
        first, root = self.fixture()
        second, peer = self.fixture("Toggle", "control", "peer")
        self.assertEqual(validate(first, root), [])
        self.assertTrue(eligibility(first, root)["eligible"])
        self.assertTrue(eligibility(first, root, [(second, peer)])["eligible"])
        other, other_root = self.fixture("TextField", folder="input")
        result = eligibility(first, root, [(other, other_root)])
        self.assertFalse(result["eligible"])
        self.assertTrue(any("profile fingerprint differs" in x for x in result["reasons"]))

    def test_extra_required_scenario_changes_fingerprint_even_when_passing(self):
        first, root = self.fixture()
        second = copy.deepcopy(first)
        c = second["criteria"][0]
        q = {**c["requirements"][0], "id": "custom-ref", "profileScenarioId": None, "description": "Extra ref scenario"}
        c["requirements"].append(q)
        c["observations"].append({**c["observations"][0], "id": "custom-ref"})
        self.assertEqual(validate(second, root), [])
        self.assertTrue(any("requiredScenarios fingerprint differs" in x for x in eligibility(first, root, [(second, root)])["reasons"]))

    def test_provisional_or_unbound_policy_cannot_rank(self):
        r, root = self.fixture()
        r["supportPolicy"] = dict.fromkeys(["id", "version", "sha256", "evidenceId"])
        self.assertTrue(any("Frozen support matrix requires" in x for x in validate(r, root)))
        r["supportMatrix"]["status"] = "provisional"
        self.assertEqual(validate(r, root), [])
        self.assertEqual(score(r, "overall")["band"], "U")
        self.assertFalse(eligibility(r, root)["eligible"])

    def test_policy_bytes_and_matrix_are_bound(self):
        r, root = self.fixture()
        (root / "policy.json").write_text('{}')
        self.assertTrue(any("hash mismatch" in x for x in validate(r, root)))
        r["supportPolicy"]["sha256"] = digest(b'{}')
        next(e for e in r["evidence"] if e["id"] == "policy")["sha256"] = digest(b'{}')
        self.assertTrue(any("Support policy identity mismatch" in x for x in validate(r, root)))

    def test_rebound_other_policy_is_valid_but_not_comparable(self):
        first, root = self.fixture()
        other, peer = self.fixture("Toggle", "control", "peer")
        policy = json.loads((peer / "policy.json").read_text())
        policy["version"] = "2"
        write_json(peer / "policy.json", policy)
        sha = digest((peer / "policy.json").read_bytes())
        other["supportPolicy"].update(version="2", sha256=sha)
        next(e for e in other["evidence"] if e["id"] == "policy")["sha256"] = sha
        self.assertEqual(validate(other, peer), [])
        self.assertTrue(any("policy fingerprint differs" in x for x in eligibility(first, root, [(other, peer)])["reasons"]))

    def test_skill_manifest_cannot_omit_files_and_rehash(self):
        r, root = self.fixture()
        r["skill"]["files"] = [f for f in r["skill"]["files"] if f["path"] != "assets/report.template.md"]
        r["skill"]["sha256"] = fingerprint(r["skill"]["files"])
        self.assertTrue(any("Skill content identity differs" in x for x in validate(r, root)))

    def test_skill_identity_excludes_only_caches_and_tracks_ordinary_changes(self):
        root = self.root / "skill"
        root.mkdir()
        (root / "SKILL.md").write_text("original")
        original = skill_identity(root)
        (root / "__pycache__").mkdir()
        (root / "__pycache__/code.pyc").write_bytes(b'ignored')
        self.assertEqual(original, skill_identity(root))
        (root / "SKILL.md").write_text("changed")
        self.assertNotEqual(original, skill_identity(root))
        (root / "pointer").symlink_to("SKILL.md")
        self.assertEqual(next(f for f in skill_identity(root)["files"] if f["path"] == "pointer")["kind"], "symlink")

    def test_defect_rationales_required_and_blockers_independent_of_ranking(self):
        r, root = self.fixture()
        c = r["criteria"][0]
        c["observations"][0]["state"] = "fail"
        f = {"id": "F", "kind": "confirmed defect", "severity": "high", "blocking": True, "title": "Synthetic failure", "criterionIds": [c["id"]], "evidenceIds": ["observed"], "observed": "Synthetic actual", "expected": "Synthetic expected", "reproduction": ["Synthetic probe"], "owner": "fixture", "compatibility": "Not a real change", "regression": "Synthetic check"}
        r["findings"].append(f)
        self.assertTrue(any("severity and blocking rationales" in x for x in validate(r, root)))
        f.update(severityRationale="Synthetic impact requiring high severity", blockingRationale="Synthetic high severity is blocking")
        self.assertEqual(validate(r, root), [])
        self.assertEqual(score(r, "overall")["band"], "C")
        result = eligibility(r, root)
        self.assertTrue(result["eligible"])
        self.assertEqual(result["blockingFindings"], [["F"]])

    def test_legacy_valid_and_renderable_but_never_rankable(self):
        legacy = initialize("Button", schema_version=1)
        self.assertEqual(validate(legacy, self.root), [])
        self.assertIn("Button component audit", render(legacy))
        self.assertFalse(eligibility(legacy, self.root)["eligible"])
        self.assertNotIn("profile", legacy)

    def test_captured_skill_remains_usable_after_another_skill_copy_changes(self):
        frozen, changed = self.root / "frozen", self.root / "changed"
        shutil.copytree(SKILL, frozen, ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        shutil.copytree(frozen, changed)
        (changed / "SKILL.md").write_text((changed / "SKILL.md").read_text() + "\nChanged instruction\n")
        path = self.root / "frozen-report.json"
        def run(skill, *args):
            return subprocess.run([sys.executable, "-B", str(skill / "scripts/audit.py"), *args], capture_output=True, text=True)
        self.assertEqual(run(frozen, "init", "Button", "--output", str(path)).returncode, 0)
        self.assertEqual(run(frozen, "validate", str(path)).returncode, 0)
        other = run(changed, "validate", str(path))
        self.assertEqual(other.returncode, 1)
        self.assertIn("executing skill", other.stdout)
        self.assertEqual(run(frozen, "render", str(path), "--output", str(self.root / "frozen-report.md")).returncode, 0)

    def test_unresolved_environment_stays_unknown_even_with_frozen_declaration(self):
        r = initialize("Button")
        r["status"] = "complete"
        r["supportMatrix"]["status"] = "frozen"
        r["supportPolicy"]["sha256"] = "a" * 64
        for c in r["criteria"]:
            c["reviewed"] = True
            for q in c["requirements"]:
                q["applicability"]["reviewed"] = True
            for o in c["observations"]:
                o["state"] = "pass"
        self.assertEqual(score(r, "overall")["band"], "U")

    def test_cli_eligibility_exit_code_and_render_parity(self):
        r, root = self.fixture()
        path = root / "report.json"
        write_json(path, r)
        helper = str(SKILL / "scripts/audit.py")
        result = subprocess.run([sys.executable, "-B", helper, "eligibility", str(path)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertTrue(json.loads(result.stdout)["eligible"])
        output = root / "report.md"
        result = subprocess.run([sys.executable, "-B", helper, "render", str(path), "--output", str(output)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(output.read_text(), render(r))
        r["criteria"][0]["observations"][0]["state"] = "not tested"
        write_json(path, r)
        result = subprocess.run([sys.executable, "-B", helper, "eligibility", str(path)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 1)
        self.assertFalse(json.loads(result.stdout)["eligible"])


if __name__ == "__main__":
    unittest.main()
