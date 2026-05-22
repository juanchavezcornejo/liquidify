import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.git import commit_msg
from scripts.lib.report import CheckReport

ALLOWED_TYPES = {
    "feat", "fix", "refactor", "perf", "docs", "test",
    "build", "ci", "chore", "style", "revert",
}

NEEDS_LQ = {"feat", "fix", "refactor"}

SUBJECT_RE = re.compile(
    r"^(?P<type>feat|fix|refactor|perf|docs|test|build|ci|chore|style|revert)"
    r"(\((?P<scope>[a-z0-9][a-z0-9-]*[a-z0-9]|[a-z0-9])\))?"
    r"(?P<breaking>!)?"
    r": (?P<description>.+)$"
)

LQ_SUFFIX_RE = re.compile(r".*\s·\sLQ-\d{3,}$")

MAX_SUBJECT_LENGTH = 72

SCOPE_CHARS_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


class ConventionalCommit(Checker):
    name = "conventional_commit"
    stages = ["commit-msg"]

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        msg_path = self._commit_msg_path or ".git/COMMIT_EDITMSG"
        try:
            message = commit_msg(Path(msg_path))
        except Exception as e:
            report.add(
                self.name,
                f"Failed to read commit message from {msg_path}: {e}",
                severity="error",
            )
            return report

        if not message:
            report.add(
                self.name,
                "Commit message is empty",
                severity="error",
            )
            return report

        lines = message.split("\n")
        subject = lines[0]
        body_lines = lines[1:] if len(lines) > 1 else []

        if len(subject) > MAX_SUBJECT_LENGTH:
            report.add(
                self.name,
                f"Subject line exceeds {MAX_SUBJECT_LENGTH} characters "
                f"(got {len(subject)}): {subject}",
                severity="error",
            )

        match = SUBJECT_RE.match(subject)
        if not match:
            report.add(
                self.name,
                f"Subject does not match conventional commit format. "
                f"Expected: type[(scope)][!]: description. "
                f"Allowed types: {', '.join(sorted(ALLOWED_TYPES))}. "
                f"Got: {subject}",
                severity="error",
            )
            return report

        commit_type = match.group("type")
        scope = match.group("scope")
        has_bang = match.group("breaking") == "!"
        description = match.group("description")

        if scope and not SCOPE_CHARS_RE.match(scope):
            report.add(
                self.name,
                f"Scope must be kebab-case (lowercase alphanumeric with hyphens). "
                f"Got: '{scope}' in subject: {subject}",
                severity="error",
            )

        body_breaking = any(
            line.strip().startswith("BREAKING CHANGE:")
            for line in body_lines
        )

        if commit_type in NEEDS_LQ and not LQ_SUFFIX_RE.match(description):
            report.add(
                self.name,
                f"Commit type '{commit_type}' requires an LQ-NNN backlink "
                f"as middot-suffix on the subject line. "
                f"Expected: type: description · LQ-NNN. "
                f"Got: {subject}",
                severity="error",
            )

        return report
