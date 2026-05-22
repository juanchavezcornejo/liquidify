"""Report primitives consumed by check.py orchestrator and individual checkers.

Python 3.11+. dataclass-centric — Report for individual findings,
CheckReport for stage-level aggregation.
"""

import json
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Literal

Severity = Literal["error", "warning", "info"]


@dataclass(frozen=True)
class Report:
    """Single finding from a checker — the atomic unit of the hook stack.

    All fields except `checker` are optional with sensible defaults.
    A `fix` hint, if present, is rendered indented on the next line.
    """

    checker: str
    severity: Severity
    message: str = ""
    file: Path | None = None
    line: int | None = None
    fix: str | None = None


def render(reports: list[Report]) -> str:
    """One line per report, plus an indented hint when a fix is present.

    Format: ``{file}:{line}: {severity}: [{checker}] {message}``
    """
    lines: list[str] = []
    for r in reports:
        if r.file is not None and r.line is not None:
            loc = f"{r.file}:{r.line}"
        elif r.file is not None:
            loc = str(r.file)
        else:
            loc = "?:?"
        lines.append(f"{loc}: {r.severity}: [{r.checker}] {r.message}")
        if r.fix:
            lines.append(f"  hint: {r.fix}")
    return "\n".join(lines)


def render_json(reports: list[Report]) -> str:
    """JSON array of asdict() entries."""
    serialised: list[dict] = []
    for r in reports:
        d = asdict(r)
        if d.get("file") is not None:
            d["file"] = str(d["file"])
        serialised.append(d)
    return json.dumps(serialised)


def aggregate(reports: list[Report], strict: bool = False) -> int:
    """Exit code: 1 if any error (or any warning under strict=True), else 0.
    
    Note: unlike CheckReport.exit_code() which also escalates "info" to
    error under strict=True, this function intentionally skips "info"
    — info is a purely informative severity that should never fail a check.
    """
    for r in reports:
        if r.severity == "error":
            return 1
        if strict and r.severity == "warning":
            return 1
    return 0


# ---------------------------------------------------------------------------
# Backward-compat types — consumed by check.py, test_check.py, and checkers
# ---------------------------------------------------------------------------


@dataclass
class Finding:
    checker: str
    message: str
    file: str = ""
    line: int = 0
    severity: Severity = "error"


@dataclass
class CheckReport:
    stage: str
    passed: bool = True
    findings: list[Finding] = field(default_factory=list)

    def add(self, checker: str, message: str, file: str = "", line: int = 0, severity: Severity = "error"):
        self.findings.append(Finding(checker, message, file, line, severity))
        if severity == "error":
            self.passed = False

    def merge(self, other: "CheckReport") -> "CheckReport":
        self.findings.extend(other.findings)
        if not other.passed:
            self.passed = False
        return self

    def print(self, strict: bool = False):
        if not self.findings:
            return
        for f in self.findings:
            sev = f.severity
            if strict and sev in ("warning", "info"):
                sev = "error"
            icon = "\u2717" if sev == "error" else "\u26a0" if sev == "warning" else "\u2139"
            loc = f"{f.file}:{f.line}" if f.file else ""
            print(f"  {icon} [{f.checker}] {loc} {f.message}")

    def exit_code(self, strict: bool = False) -> int:
        if strict:
            for f in self.findings:
                if f.severity in ("warning", "info"):
                    return 1
        return 1 if self.passed is False else 0

    def to_dict(self) -> dict:
        return {
            "stage": self.stage,
            "passed": self.passed,
            "findings": [
                {
                    "checker": f.checker,
                    "message": f.message,
                    "file": f.file,
                    "line": f.line,
                    "severity": f.severity,
                }
                for f in self.findings
            ],
        }
