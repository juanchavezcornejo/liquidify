"""Schema 3 behavior; all receipts are synthetic, never component evidence."""
import copy
import json
import subprocess
import sys
import unittest
from pathlib import Path

import test_profiles as legacy
from capture import write_json
from profiles import SKILL, eligibility
from report import initialize, score, validate
from presentation import MODES, aspect_scores, color_band, render_html, render_markdown


def fixture(case, folder="report"):
    r, root = case.fixture(folder=folder, schema_version=3)
    r["supportMatrix"]["status"] = "provisional"
    r["supportPolicy"] = dict.fromkeys(("id", "version", "sha256", "evidenceId"))
    r["conventionMappings"] = [{"criterionId": c["id"], "rule": "Synthetic project rule §1 (fixture only)", "evidenceId": "observed"} for c in r["criteria"] if c["id"].startswith("conventions.")]
    return r, root


def criterion(report, id):
    return next(c for c in report["criteria"] if c["id"] == id)


def failure(report, id="api.callable", severity="high", title="Synthetic failure"):
    c = criterion(report, id)
    c["observations"][0]["state"] = "fail"
    f = {"id": "F" + str(len(report["findings"])), "kind": "confirmed defect", "severity": severity, "blocking": True,
         "title": title, "criterionIds": [id], "evidenceIds": ["observed"], "observed": "Synthetic code/UI impact", "expected": "Change the synthetic fixture to preserve the contract.",
         "reproduction": ["Synthetic probe"], "owner": "fixture", "compatibility": "No real change", "regression": "Synthetic regression",
         "severityRationale": "Synthetic demonstrated impact", "blockingRationale": "Synthetic rule"}
    report["findings"].append(f)
    return f


def reviews(report, id):
    c = criterion(report, id)
    o = c["observations"][0]
    report["accessibilityReviews"] += [{"criterionId": id, "requirementId": o["id"], "environmentId": o["environmentId"], "mode": mode, "theme": theme,
        "status": "tested", "note": "Synthetic computed colors and behavior", "evidenceIds": ["observed"]} for mode in MODES for theme in ("light", "dark")]
    report["findings"][-1]["alternatePresentation"] = {"assessment": "not-conforming", "note": "Synthetic failure persists", "evidenceIds": ["observed"]}


class PresentationTests(unittest.TestCase):
    def setUp(self):
        self.case = legacy.ProfileTests()
        self.case.setUp()
        self.addCleanup(self.case.doCleanups)
        self.r, self.root = fixture(self.case)

    def aspect(self, id):
        return next(x for x in aspect_scores(self.r)["aspects"] if x["id"] == id)

    def test_new_contract_no_release_policy_penalty(self):
        self.assertEqual(self.r["schemaVersion"], 3)
        self.assertEqual(len(self.r["criteria"]), 44)
        self.assertEqual(self.r["releasePolicy"], "deferred")
        self.assertEqual(validate(self.r, self.root), [])
        result = aspect_scores(self.r)
        self.assertEqual(len(result["aspects"]), 11)
        self.assertEqual(result["global"]["value"], 10)
        self.assertFalse(result["global"]["partial"])
        self.assertTrue(eligibility(self.r, self.root)["eligible"])
        self.r["releasePolicy"] = "verified"
        self.assertTrue(validate(self.r, self.root))

    def test_endpoints_and_mixed_scores(self):
        for c in self.r["criteria"]:
            for o in c["observations"]:
                o["state"] = "fail"
        self.assertEqual(aspect_scores(self.r)["global"]["value"], 1)
        c = criterion(self.r, "api.callable")
        for o in c["observations"]:
            o["state"] = "pass"
        self.assertEqual(self.aspect("api")["value"], 3.25)
        self.assertAlmostEqual(aspect_scores(self.r)["global"]["value"], (3.25 + 10) / 11)

    def test_unknown_excluded_and_partial(self):
        c = criterion(self.r, "api.callable")
        c["observations"].clear()
        self.assertEqual(self.aspect("api")["value"], 10)
        self.assertTrue(self.aspect("api")["partial"])
        self.assertTrue(aspect_scores(self.r)["global"]["partial"])
        self.assertEqual(validate(self.r, self.root), [])
        self.assertFalse(eligibility(self.r, self.root)["eligible"])

    def test_failed_criterion_with_unknown_scenario_is_partial(self):
        failure(self.r, "api.callable")
        criterion(self.r, "api.callable")["observations"][-1]["state"] = "not tested"
        self.assertTrue(self.aspect("api")["partial"])
        self.assertEqual(self.aspect("api")["value"], 7.75)

    def test_unverified_last_global_equal_aspects(self):
        for c in self.r["criteria"]:
            if c["id"].startswith("performance."):
                c["observations"].clear()
        failure(self.r, "api.callable")
        result = aspect_scores(self.r)
        self.assertEqual(result["aspects"][-1]["label"], "Performance")
        self.assertIsNone(result["aspects"][-1]["value"])
        self.assertEqual(result["aspects"][0]["label"], "API")
        self.assertAlmostEqual(result["global"]["value"], (7.75 + 9 * 10) / 10)
        self.assertTrue(result["global"]["partial"])
        self.assertIn("Not verified", render_html(self.r))

    def test_empty_and_na_do_not_inflate_score(self):
        r = initialize("Button")
        self.assertIsNone(aspect_scores(r)["global"]["value"])
        self.assertTrue(aspect_scores(r)["global"]["partial"])
        for c in r["criteria"]:
            c.update(reviewed=True, applicable=False, observations=[])
            for q in c["requirements"]:
                q["applicability"].update(reviewed=True, applicable=False)
        self.assertIsNone(aspect_scores(r)["global"]["value"])
        self.assertFalse(aspect_scores(r)["global"]["partial"])

    def test_combined_apple_and_react_mapping(self):
        failure(self.r, "swiftui.mapping")
        self.assertLess(self.aspect("apple")["value"], 10)
        for c in self.r["criteria"]:
            if c["id"].startswith("react."):
                c["observations"].clear()
        self.assertIsNone(self.aspect("code")["value"])

    def test_boundaries(self):
        for value, color in [(None,"unverified"),(1,"red"),(3.999,"red"),(4,"amber"),(6.999,"amber"),(7,"teal"),(8.999,"teal"),(9,"green"),(10,"green")]:
            self.assertEqual(color_band(value), color)

    def test_accessibility_requires_all_modes_and_themes(self):
        failure(self.r, "accessibility.keyboard")
        self.assertTrue(any("high-contrast" in x for x in validate(self.r, self.root)))
        reviews(self.r, "accessibility.keyboard")
        self.assertEqual(validate(self.r, self.root), [])
        self.assertTrue(self.r["findings"][0]["blocking"])
        for i in range(8):
            saved = self.r["accessibilityReviews"].pop(i)
            self.assertTrue(any("high-contrast" in x for x in validate(self.r, self.root)))
            self.r["accessibilityReviews"].insert(i, saved)

    def test_unavailable_unsupported_and_mixed_target(self):
        failure(self.r, "accessibility.keyboard")
        reviews(self.r, "accessibility.keyboard")
        mode = self.r["accessibilityReviews"][-1]
        mode["status"] = "unavailable"
        self.assertTrue(any("high-contrast" in x for x in validate(self.r, self.root)))
        mode["status"] = "unsupported"
        self.assertEqual(validate(self.r, self.root), [])
        mode["evidenceIds"] = []
        self.assertTrue(any("target-bound" in x for x in validate(self.r, self.root)))
        mode["evidenceIds"] = ["observed"]
        self.r["evidence"][0]["targetSha256"] = "b" * 64
        self.assertTrue(any("target-bound" in x for x in validate(self.r, self.root)))

    def test_contrast_alternate_review_and_noncontrast_failure(self):
        f = failure(self.r, "accessibility.contrast")
        reviews(self.r, "accessibility.contrast")
        for assessment in ("unresolved", "conforming-reachable", "not-relevant"):
            f["alternatePresentation"]["assessment"] = assessment
            self.assertTrue(validate(self.r, self.root))
        for assessment in ("not-conforming", "not-reachable"):
            f["alternatePresentation"]["assessment"] = assessment
            self.assertEqual(validate(self.r, self.root), [])
        f = failure(self.r, "accessibility.keyboard")
        reviews(self.r, "accessibility.keyboard")
        f["alternatePresentation"]["assessment"] = "not-relevant"
        self.assertEqual(validate(self.r, self.root), [])

    def test_cannot_attach_accessibility_claim_to_unrelated_failure(self):
        f = failure(self.r)
        f["criterionIds"].append("accessibility.keyboard")
        f["alternatePresentation"] = {"assessment": "not-relevant", "note": "Fixture", "evidenceIds": ["observed"]}
        self.assertTrue(any("own failed scenario" in x for x in validate(self.r, self.root)))

    def test_unresolved_accessibility_retained_internally(self):
        c = criterion(self.r, "accessibility.contrast")
        c["observations"][0].update(state="not tested", note="Synthetic contrast measurement awaiting app mode")
        self.assertEqual(validate(self.r, self.root), [])
        self.assertTrue(self.aspect("accessibility")["partial"])
        self.assertNotIn("awaiting app mode", render_html(self.r))

    def test_conventions_need_real_rule_binding(self):
        self.r["conventionMappings"].clear()
        self.assertTrue(any("captured project rule" in x for x in validate(self.r, self.root)))
        self.r["conventionMappings"] = [{"criterionId":"conventions.invented", "rule":"Personal preference", "evidenceId":"observed"}]
        self.assertTrue(any("convention criterion" in x for x in validate(self.r, self.root)))

    def test_html_escaping_order_and_concise_content(self):
        f = failure(self.r, "api.callable", "low", "<script>alert('x')</script>")
        failure(self.r, "behavior.activation", "critical", "Critical synthetic issue")
        rec = copy.deepcopy(f)
        rec.update(id="R", kind="recommendation", severity="high", blocking=False, title="Recommendation")
        gap = copy.deepcopy(rec)
        gap.update(id="G", kind="evidence gap", title="Hidden gap")
        self.r["findings"] += [rec, gap]
        self.r["component"] = "Synthetic <unsafe>"
        html = render_html(self.r)
        self.assertNotIn("<script>", html)
        self.assertIn("&lt;script&gt;", html)
        self.assertIn("Synthetic &lt;unsafe&gt;", html)
        self.assertLess(html.index("Critical synthetic issue"), html.index("&lt;script&gt;"))
        self.assertLess(html.index("&lt;script&gt;"), html.index("Recommendation"))
        self.assertNotIn("Hidden gap", html)
        self.assertIn("Blocking", html)
        self.assertIn('aria-label="Global:', html)
        self.assertIn("7.8/10", html)
        for forbidden in ("Evidence at a glance", "Manual handoff", "Limitations", "Evidence files", "CORE VERIFIED", "Criteria and observations"):
            self.assertNotIn(forbidden, html)
        self.assertIn("Proposed fix:", render_markdown(self.r))

    def test_render_cli_both_formats_and_stored_score_validation(self):
        self.r["scores"] = {lens: score(self.r, lens) for lens in ("overall", "apple")}
        path = self.root / "report.json"
        write_json(path, self.r)
        before = path.read_bytes()
        for extension in ("html", "md"):
            out = self.root / ("report." + extension)
            done = subprocess.run([sys.executable,"-B",str(SKILL/"scripts/audit.py"),"render",str(path),"--output",str(out)],capture_output=True,text=True)
            self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
            self.assertTrue(out.is_file())
        self.assertEqual(before, path.read_bytes())
        self.r["scores"]["overall"]["global"]["value"] = 9
        self.assertIn("Stored score mismatch", validate(self.r, self.root))

    def test_legacy_scores_and_render_do_not_depend_on_new_skill(self):
        r, root = self.case.fixture(folder="legacy")
        # A changed, internally consistent historical identity must remain
        # readable without claiming it matches the executing skill.
        from profiles import fingerprint
        r["skill"]["files"][0]["sha256"] = "b" * 64
        r["skill"]["sha256"] = fingerprint(r["skill"]["files"])
        r["scores"] = {lens: score(r, lens) for lens in ("overall", "apple")}
        self.assertEqual(r["scores"]["overall"]["lower"], 100)
        self.assertEqual(r["scores"]["overall"]["band"], "A")
        self.assertEqual(validate(r, root, verify_skill=False), [])
        self.assertTrue(validate(r, root))
        self.assertIn("100.00–100.00/100", render_html(r))
