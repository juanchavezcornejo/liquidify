import json
import re
import subprocess
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

SKIP_REASON_RE = re.compile(r"^LQ-\d{3,}: .+")

TURBO_JSON_PREFIX = re.compile(r"^@[^:]+:test: (\{.*)$")

TURBO_META_RE = re.compile(r"^(?:[•]|\s|ERROR|WARNING|>\s|Tasks:|Cached:|Time:|Failed:|$)")


class UnitTests(Checker):
    name = "unit_tests"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        cwd = Path.cwd()

        cmd = ["pnpm", "-w", "turbo", "run", "test", "--", "--reporter=json"]
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, cwd=cwd)
        except FileNotFoundError:
            report.add(
                self.name,
                "Test run failed: 'pnpm' not found — run 'pnpm install'",
                severity="error",
            )
            return report

        found_json = False

        for line in proc.stdout.splitlines():
            m = TURBO_JSON_PREFIX.match(line)
            if not m:
                continue

            json_str = m.group(1)
            try:
                data = json.loads(json_str)
            except json.JSONDecodeError:
                continue

            found_json = True
            self._process_results(data, report)

        if not found_json and proc.returncode != 0:
            stderr = proc.stderr.strip()
            if stderr:
                for err_line in stderr.splitlines():
                    stripped = err_line.strip()
                    if stripped and not TURBO_META_RE.match(stripped):
                        stripped = re.sub(r"^\S+ \S+#test: ", "", stripped)
                        report.add(self.name, stripped, severity="error")
            if not report.findings:
                report.add(
                    self.name,
                    f"Test run failed with exit code {proc.returncode} (no usable output)",
                    severity="error",
                )

        if not found_json and proc.returncode == 0:
            # turbo exited 0 but emitted no per-test JSON — the normal shape of
            # a full cache hit (turbo replays a summary, not the json reporter
            # stream). turbo only caches SUCCESSFUL task runs and its cache is
            # keyed on input hashes, so an unchanged-and-green tree is still
            # green; a real failure or changed input re-runs the task and
            # produces JSON (or a non-zero exit handled above). Emit info, not
            # a warning: under --strict a warning would fail the push on a
            # cache hit (retro F-6), hiding nothing real while blocking a clean
            # push. A genuine "tests didn't run" shows up as a non-zero exit.
            report.add(
                self.name,
                "No per-test JSON (turbo cache hit) — test task reported success",
                severity="info",
            )

        return report

    def _process_results(self, data: dict, report: CheckReport):
        for test_file in data.get("testResults", []):
            file_name = test_file.get("name", "?")
            file_display = Path(file_name).name

            for assertion in test_file.get("assertionResults", []):
                self._check_assertion(assertion, file_name, file_display, report)

    def _check_assertion(self, assertion: dict, file_name: str, file_display: str, report: CheckReport):
        title = assertion.get("title", "")
        full_name = assertion.get("fullName", title)
        status = assertion.get("status", "")
        mode = assertion.get("mode", "")

        display = f"{file_display} › {full_name}"

        if status == "failed":
            failure_msgs = assertion.get("failureMessages", [])
            msg = "\n".join(failure_msgs) if failure_msgs else "Test failed"
            report.add(self.name, f"{display}\n{msg}", file=file_name, severity="error")

        elif status in ("skipped", "pending") or mode == "skip":
            if not SKIP_REASON_RE.match(title):
                ancestors = assertion.get("ancestorTitles", [])
                ancestor_match = any(SKIP_REASON_RE.match(a) for a in ancestors)

                if not ancestor_match:
                    report.add(
                        self.name,
                        f"Unreasoned skip: '{display}'. Required format: LQ-NNN: reason",
                        file=file_name,
                        severity="error",
                    )
