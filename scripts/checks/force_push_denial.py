import subprocess

from scripts.checks._base import Checker
from scripts.lib.git import pre_push_refs
from scripts.lib.report import CheckReport

ZERO_SHA = "0" * 40


class ForcePushDenial(Checker):
    name = "force_push_denial"
    stages = ["pre-push"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        refs = getattr(self, "_refs", None)
        if refs is None:
            refs = pre_push_refs()

        for local_ref, local_sha, remote_ref, remote_sha in refs:
            if local_sha == ZERO_SHA:
                report.add(
                    self.name,
                    f"Refusing to delete remote ref {remote_ref}: push would delete branch",
                    severity="error",
                )
                continue

            if remote_sha == ZERO_SHA:
                continue

            result = subprocess.run(
                ["git", "merge-base", "--is-ancestor", remote_sha, local_sha],
                capture_output=True,
            )

            if result.returncode != 0:
                report.add(
                    self.name,
                    f"{remote_ref}: would orphan {remote_sha[:7]}",
                    severity="error",
                )

        return report
