import re
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

REQUIRED_SECTIONS = [
    "Purpose",
    "Anatomy",
    "Variants",
    "States",
    "Sizes",
    "Interaction",
    "Accessibility",
    "Tokens",
    "Platforms",
    "Acceptance criteria",
    "Out of scope",
]

H2_RE = re.compile(r"^##\s+(.+)$")


def _parse_sections(content: str) -> list[tuple[str, int, list[str]]]:
    """Parse a spec.md into (heading, start_line, content_lines) tuples."""
    lines = content.split("\n")
    sections: list[tuple[str, int, list[str]]] = []
    current_heading: str | None = None
    current_start: int = 0
    current_lines: list[str] = []

    for i, line in enumerate(lines):
        m = H2_RE.match(line)
        if m:
            if current_heading is not None:
                sections.append((current_heading, current_start, current_lines))
            current_heading = m.group(1).strip()
            current_start = i + 1
            current_lines = []
        elif current_heading is not None:
            current_lines.append(line)

    if current_heading is not None:
        sections.append((current_heading, current_start, current_lines))

    return sections


def _non_blank_count(lines: list[str]) -> int:
    return sum(1 for line in lines if line.strip())


class SpecValidate(Checker):
    name = "spec_validate"
    stages = ["pre-commit"]
    file_globs = ["packages/*/src/components/*/spec.md"]

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)

        spec_files = [f for f in self._changed_files if f.name == "spec.md"]

        if not spec_files:
            return report

        for spec_path in spec_files:
            try:
                content = spec_path.read_text()
            except (FileNotFoundError, OSError) as e:
                report.add(
                    self.name,
                    f"Could not read {spec_path}: {e}",
                    file=str(spec_path),
                    severity="error",
                )
                continue

            sections = _parse_sections(content)

            if not sections:
                report.add(
                    self.name,
                    f"{spec_path}: no ## sections found — spec must have 11 H2-headed sections",
                    file=str(spec_path),
                    severity="error",
                )
                continue

            headings = [h for h, _, _ in sections]

            for i, (heading, start, lines) in enumerate(sections):
                if i >= len(REQUIRED_SECTIONS):
                    report.add(
                        self.name,
                        f"{spec_path}: extra section {i + 1} \"{heading}\" — spec must have exactly 11 sections",
                        file=str(spec_path),
                        line=start,
                        severity="error",
                    )
                    continue

                expected = REQUIRED_SECTIONS[i]
                if heading != expected:
                    pos = "out-of-order"
                    for j, rs in enumerate(REQUIRED_SECTIONS):
                        if heading == rs:
                            pos = f"found at position {i + 1}, expected at {j + 1}"
                            break
                    else:
                        pos = "unrecognised"
                    report.add(
                        self.name,
                        f"{spec_path}: section {i + 1} ({pos}) — expected \"{expected}\", got \"{heading}\"",
                        file=str(spec_path),
                        line=start,
                        severity="error",
                    )
                    continue

                if _non_blank_count(lines) < 1:
                    report.add(
                        self.name,
                        f"{spec_path}: section {i + 1} ({heading}) empty — must have ≥1 non-blank content line",
                        file=str(spec_path),
                        line=start,
                        severity="error",
                    )

            if len(headings) < len(REQUIRED_SECTIONS):
                for i in range(len(headings), len(REQUIRED_SECTIONS)):
                    report.add(
                        self.name,
                        f"{spec_path}: section {i + 1} ({REQUIRED_SECTIONS[i]}) missing",
                        file=str(spec_path),
                        severity="error",
                    )

        return report
