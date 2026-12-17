import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.git import commit_msg
from scripts.lib.report import Report

ALLOWED_TYPES = {
    "feat", "fix", "refactor", "perf", "docs", "test",
    "build", "ci", "chore", "style", "revert",
}

NEEDS_LQ = {"feat", "fix", "refactor"}

_TYPE_PATTERN = "|".join(sorted(ALLOWED_TYPES))

SUBJECT_RE = re.compile(
    fr"^(?P<type>{_TYPE_PATTERN})"
    r"(\((?P<scope>[a-z0-9][a-z0-9-]*[a-z0-9]|[a-z0-9])\))?"
    r"(?P<breaking>!)?"
    r": (?P<description>.+)$"
)

# LQ ref is a plain ticket number (\d{3,}, e.g. LQ-401) or a triage-bucket id —
# two digits plus an uppercase letter (\d{2}[A-Z], e.g. LQ-70A). A bare two-digit
# number (LQ-12) stays invalid. Mirrors scripts/checks/branch_name.py.
LQ_SUFFIX_RE = re.compile(r"(?P<summary>.*) · LQ-(?:\d{3,}|\d{2}[A-Z])$")

MAX_SUBJECT_LENGTH = 72
MAX_HEADER_LENGTH = 100

SCOPE_CHARS_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def length_errors(match: re.Match[str]) -> list[str]:
    """Budget the human summary separately from the type, scope and ticket."""
    header = match.group(0)
    description = match.group("description")
    suffix = LQ_SUFFIX_RE.fullmatch(description)
    summary = suffix.group("summary") if suffix else description
    errors = []
    if not summary.strip():
        errors.append("Commit summary is empty")
    if len(summary) > MAX_SUBJECT_LENGTH:
        errors.append(f"summary is {len(summary)} chars, max {MAX_SUBJECT_LENGTH}")
    if len(header) > MAX_HEADER_LENGTH:
        errors.append(f"header is {len(header)} chars, max {MAX_HEADER_LENGTH}")
    return errors


class ConventionalCommit(Checker):
    name = "conventional_commit"
    stage = "commit-msg"

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []

        msg_path = Path(".git/COMMIT_EDITMSG")
        try:
            message = commit_msg(msg_path)
        except (FileNotFoundError, OSError) as e:
            return [Report(
                checker=self.name,
                message=f"Failed to read commit message from {msg_path}: {e}",
                severity="error",
            )]

        if not message:
            return [Report(
                checker=self.name,
                message="Commit message is empty",
                severity="error",
            )]

        subject = message.split("\n")[0]

        match = SUBJECT_RE.match(subject)
        if not match:
            reports.append(Report(
                checker=self.name,
                message=f"Subject does not match conventional commit format. "
                f"Expected: type[(scope)][!]: description. "
                f"Allowed types: {', '.join(sorted(ALLOWED_TYPES))}. "
                f"Got: {subject}",
                severity="error",
            ))
            return reports

        for error in length_errors(match):
            reports.append(Report(checker=self.name, message=error, severity="error"))

        commit_type = match.group("type")
        scope = match.group("scope")

        if scope and not SCOPE_CHARS_RE.match(scope):
            reports.append(Report(
                checker=self.name,
                message=f"Scope must be kebab-case (lowercase alphanumeric with hyphens). "
                f"Got: '{scope}' in subject: {subject}",
                severity="error",
            ))

        if commit_type in NEEDS_LQ and not LQ_SUFFIX_RE.match(subject):
            reports.append(Report(
                checker=self.name,
                message=f"Commit type '{commit_type}' requires an LQ-NNN backlink "
                f"as middot-suffix on the subject line. "
                f"Expected: type: description · LQ-NNN. "
                f"Got: {subject}",
                severity="error",
            ))

        return reports
