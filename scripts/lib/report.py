from dataclasses import dataclass, field
from typing import Literal

Severity = Literal["error", "warning", "note"]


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
            icon = "✗" if f.severity == "error" else "⚠" if f.severity == "warning" else "ℹ"
            loc = f"{f.file}:{f.line}" if f.file else ""
            print(f"  {icon} [{f.checker}] {loc} {f.message}")

    def exit_code(self) -> int:
        return 1 if self.passed is False else 0
