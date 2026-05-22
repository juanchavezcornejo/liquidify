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

    def aggregate(self, other: "CheckReport") -> "CheckReport":
        return self.merge(other)

    def print(self, strict: bool = False):
        if not self.findings:
            return
        for f in self.findings:
            sev = f.severity
            if strict and sev in ("warning", "note"):
                sev = "error"
            icon = "✗" if sev == "error" else "⚠" if sev == "warning" else "ℹ"
            loc = f"{f.file}:{f.line}" if f.file else ""
            print(f"  {icon} [{f.checker}] {loc} {f.message}")

    def exit_code(self, strict: bool = False) -> int:
        if strict:
            for f in self.findings:
                if f.severity in ("warning", "note"):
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
