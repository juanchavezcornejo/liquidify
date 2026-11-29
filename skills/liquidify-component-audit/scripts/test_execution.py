"""Regression coverage for subprocess lifetime, output isolation and eval receipts."""
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from capture import execute_process, read_json, write_json
import probe_fixtures
import run_evals


class ExecutionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.skill = self.root / "skill"
        self.skill.mkdir()
        (self.skill / "SKILL.md").write_text("Fixture skill")
        self.case = {"id": "opaque", "evalId": 0, "component": "Button", "slug": "button", "path": str(self.root)}

    def test_cli_entrypoints_do_not_create_bytecode_in_skill_checkout(self):
        copied = self.root / "copied-skill"
        shutil.copytree(Path(__file__).resolve().parents[1], copied,
                        ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        before = {str(p.relative_to(copied)): p.read_bytes()
                  for p in copied.rglob("*") if p.is_file()}
        env = dict(os.environ)
        env.pop("PYTHONDONTWRITEBYTECODE", None)
        env.pop("PYTHONPYCACHEPREFIX", None)
        for name in ("audit", "fixtures", "probe_fixtures", "run_evals", "summarize_evals"):
            result = subprocess.run([sys.executable, str(copied / "scripts" / f"{name}.py"), "--help"],
                                    env=env, capture_output=True, timeout=10)
            self.assertEqual(result.returncode, 0, result.stderr.decode())
        after = {str(p.relative_to(copied)): p.read_bytes()
                 for p in copied.rglob("*") if p.is_file()}
        self.assertEqual(before, after)

    def descendant_script(self):
        # The parent accepts TERM, but its child ignores it and keeps inherited
        # output handles. Killing only the direct process leaves a late write.
        marker, ready = self.root / "escaped-write", self.root / "child-ready"
        child = ("import signal,time; from pathlib import Path; "
                 "signal.signal(signal.SIGTERM, signal.SIG_IGN); "
                 f"Path({str(ready)!r}).write_text('ready'); time.sleep(1.0); "
                 f"Path({str(marker)!r}).write_text('escaped')")
        script = ("import subprocess,sys,time\nfrom pathlib import Path\n"
                  f"subprocess.Popen([sys.executable, '-c', {child!r}])\n"
                  f"while not Path({str(ready)!r}).exists(): time.sleep(.01)\n"
                  "print('parent stdout', flush=True)\nprint('parent stderr', file=sys.stderr, flush=True)\ntime.sleep(10)\n")
        return script, marker, ready

    def assert_stopped(self, marker, ready):
        self.assertTrue(ready.exists(), "child must have started for this regression to discriminate")
        time.sleep(1.05)
        self.assertFalse(marker.exists(), "a child survived the timeout and wrote after the receipt")

    def test_capture_kills_term_resistant_descendant_after_parent_exits(self):
        script, marker, ready = self.descendant_script()
        result = execute_process([sys.executable, "-c", script], self.root, .5, terminate_grace=.1)
        self.assertTrue(result["timedOut"])
        self.assertNotEqual(result["exitCode"], 0)
        self.assertEqual(result["stdout"], b"parent stdout\n")
        self.assertEqual(result["stderr"], b"parent stderr\n")
        self.assert_stopped(marker, ready)

    def test_probe_timeout_stops_descendants_and_retains_partial_receipts(self):
        script, marker, ready = self.descendant_script()
        result = probe_fixtures.execute(self.root, "timeout", [sys.executable, "-c", script], .5)
        self.assertTrue(result["timedOut"])
        self.assertEqual(read_json(self.root / "audit-evidence/timeout/command.json"), result)
        self.assertEqual((self.root / "audit-evidence/timeout/stdout.txt").read_text(), "parent stdout\n")
        self.assert_stopped(marker, ready)

    def fake_cli(self, script):
        bindir = self.root / "bin"
        bindir.mkdir()
        command = bindir / "codex"
        command.write_text(f"#!{sys.executable}\nimport sys\nif '--version' in sys.argv:\n print('fixture-cli 1.2.3')\n sys.exit(0)\n" + script)
        command.chmod(0o755)
        return bindir, command

    def test_eval_timeout_stops_descendants_without_claiming_completion(self):
        script, marker, ready = self.descendant_script()
        bindir, command = self.fake_cli(script)
        version = run_evals.runtime_version(str(command))
        with patch.dict(os.environ, {"PATH": str(bindir) + os.pathsep + os.environ["PATH"]}):
            result = run_evals.execute((self.case, "codex", "with_skill", 1, self.root / "runs", self.skill, .5, version))
        self.assertEqual(result["status"], "timeout")
        run = read_json(self.root / "runs/codex/eval-opaque/with_skill/run-1/run.json")
        self.assertTrue(run["timedOut"])
        self.assertFalse(run["structuredOutput"])
        self.assertEqual(run["runtimeVersion"], "fixture-cli 1.2.3")
        self.assert_stopped(marker, ready)

    def successful_eval(self):
        decision = json.dumps({"component": "Button", "findings": []})
        event = json.dumps({"type": "item.completed", "item": {"type": "agent_message", "text": decision}})
        bindir, command = self.fake_cli(f"sys.stdin.read()\nprint({event!r})\n")
        version = run_evals.runtime_version(str(command))
        with patch.dict(os.environ, {"PATH": str(bindir) + os.pathsep + os.environ["PATH"]}):
            result = run_evals.execute((self.case, "codex", "with_skill", 1, self.root / "runs", self.skill, 5, version))
        self.assertEqual(result["status"], "completed")
        return self.root / "runs/codex/eval-opaque/with_skill/run-1"

    def test_eval_metadata_records_exact_prompt_version_and_unknown_model(self):
        outdir = self.successful_eval()
        metadata = read_json(outdir / "eval_metadata.json")
        self.assertEqual(metadata["eval_id"], 0)
        self.assertEqual(metadata["prompt"], (outdir / "prompt.txt").read_text())
        self.assertIn("button-audit-judgment", metadata["eval_name"])
        self.assertEqual(metadata["assertions"], [])
        run = read_json(outdir / "run.json")
        self.assertEqual(run["runtimeVersion"], "fixture-cli 1.2.3")
        self.assertEqual(run["runtimeVersionReceipt"]["stdout"], "fixture-cli 1.2.3\n")
        self.assertIsNone(run["model"])
        self.assertIsNone(run["usage"])
        self.assertIsNone(read_json(outdir / "timing.json")["total_tokens"])
        self.assertFalse((outdir / "grading.json").exists())

    def test_official_viewer_loads_nested_eval_metadata(self):
        viewer_path = Path.home() / ".agents/skills/skill-creator/eval-viewer/generate_review.py"
        if not viewer_path.is_file():
            self.skipTest("Official skill-creator viewer is not installed")
        outdir = self.successful_eval()
        spec = importlib.util.spec_from_file_location("audit_test_official_viewer", viewer_path)
        viewer = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(viewer)
        runs = viewer.find_runs(self.root / "runs")
        self.assertEqual(len(runs), 1)
        self.assertEqual(runs[0]["eval_id"], 0)
        self.assertEqual(runs[0]["prompt"], (outdir / "prompt.txt").read_text())
        self.assertIsNone(runs[0]["grading"])

    def test_unavailable_version_is_null_with_failure_receipt(self):
        version = run_evals.runtime_version(str(self.root / "missing-cli"))
        self.assertIsNone(version["version"])
        self.assertIsNone(version["exitCode"])
        self.assertIsNotNone(version["error"])

    def test_single_arm_rerun_records_selected_arm_and_preserves_case_id(self):
        manifest = self.root / "manifest.json"
        write_json(manifest, {"cases": [{**self.case, "id": "first"}, {**self.case, "id": "second"}]})
        output = self.root / "iteration"
        argv = ["run_evals.py", "--manifest", str(manifest), "--skill", str(self.skill), "--baseline", str(self.skill),
                "--output", str(output), "--runtime", "codex", "--arm", "with_skill", "--case", "second", "--repeats", "3"]
        jobs = []
        def collect(job):
            jobs.append(job)
            return {"status": "test-double"}
        with patch.object(sys, "argv", argv), patch.object(run_evals, "execute", side_effect=collect), \
                patch.object(run_evals, "runtime_version", return_value={"version": "fixture"}), patch("builtins.print"):
            run_evals.main()
        plan = read_json(output / "evaluation-plan.json")
        self.assertEqual(plan["arms"], ["with_skill"])
        self.assertEqual(plan["runs"], 3)
        self.assertEqual({job[2] for job in jobs}, {"with_skill"})
        self.assertEqual({job[0]["evalId"] for job in jobs}, {1})
        self.assertIn("prior iteration", plan["comparison"])

    @unittest.skipUnless(shutil.which("node"), "Node is required for the browser output guard")
    def test_browser_output_rejects_external_alias_into_library_before_mkdir(self):
        library = self.root / "library"
        library.mkdir()
        alias = self.root / "outside-alias"
        alias.symlink_to(library, target_is_directory=True)
        script = Path(__file__).with_name("browser_probe.mjs")
        for output in (library / "direct-evidence", alias / "aliased-evidence"):
            with self.subTest(output=output):
                result = subprocess.run(["node", str(script), "--library", str(library), "--url", "http://example.invalid",
                                         "--selector", "button", "--output", str(output)], capture_output=True, text=True, timeout=10)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("outside the library copy", result.stderr)
                self.assertFalse(output.exists())


if __name__ == "__main__":
    unittest.main()
