"""Unit tests for scripts/checks/spec_validate.py."""
import tempfile
from pathlib import Path

from scripts.checks.spec_validate import (
    REQUIRED_SECTIONS,
    H2_RE,
    _parse_sections,
    _non_blank_count,
    SpecValidate,
)
from scripts.lib.report import CheckReport

VALID_SPEC = """# Test Component

## Purpose
This component solves a specific user problem.

## Anatomy
- `prop1: string`
- `prop2?: number` (default: 0)

## Variants
### Primary
The default variant.

### Secondary
A subdued variant.

## States
- rest: idle state
- hover: pointer over
- focus-visible: keyboard focused
- active: pressed
- disabled: non-interactive
- loading: async operation
- error: failure state

## Sizes
- sm: 32px
- md: 40px
- lg: 48px

## Interaction
- Click activates primary action
- Enter/Space on focus activates
- Tab moves to next focusable

## Accessibility
WCAG 2.2 AA contrast on every state. Reduced motion fallback. Forced-colors mode.

## Tokens
- --lq-color-surface
- --lq-color-text

## Platforms
- iOS: glass blur 20px
- web: glass blur 12px

## Acceptance criteria
- Unit: renders all variants
- Visual: snapshots on light/dark

## Out of scope
Animations beyond CSS transitions.
"""


def _run_checker(content: str) -> CheckReport:
    """Create a temp spec file, run SpecValidate against it, return report."""
    tmpdir = tempfile.mkdtemp(suffix="_spec")
    try:
        spec_path = Path(tmpdir) / "spec.md"
        spec_path.write_text(content)
        checker = SpecValidate(
            changed_files=[spec_path], stage="pre-commit"
        )
        return checker.run()
    finally:
        import shutil
        shutil.rmtree(tmpdir, ignore_errors=True)


def _findings(report: CheckReport) -> list[str]:
    return [f.message for f in report.findings]


class TestREQUIRED_SECTIONS:
    def test_has_exactly_11_sections(self):
        assert len(REQUIRED_SECTIONS) == 11

    def test_first_is_purpose(self):
        assert REQUIRED_SECTIONS[0] == "Purpose"

    def test_last_is_out_of_scope(self):
        assert REQUIRED_SECTIONS[-1] == "Out of scope"

    def test_all_sections_have_content(self):
        for s in REQUIRED_SECTIONS:
            assert s, f"Empty section name at index {REQUIRED_SECTIONS.index(s)}"


class TestH2Regex:
    def test_matches_standard_heading(self):
        m = H2_RE.match("## Purpose")
        assert m
        assert m.group(1) == "Purpose"

    def test_matches_heading_with_spaces(self):
        m = H2_RE.match("## Acceptance criteria")
        assert m
        assert m.group(1) == "Acceptance criteria"

    def test_does_not_match_h1(self):
        assert H2_RE.match("# Purpose") is None

    def test_does_not_match_h3(self):
        assert H2_RE.match("### Purpose") is None

    def test_does_not_match_inline(self):
        assert H2_RE.match("text ## Purpose") is None

    def test_captures_trailing_spaces(self):
        m = H2_RE.match("## Purpose  ")
        assert m
        assert m.group(1) == "Purpose  "


class TestParseSections:
    def test_parses_valid_spec(self):
        sections = _parse_sections(VALID_SPEC)
        assert len(sections) == 11
        for (heading, _, _), expected in zip(sections, REQUIRED_SECTIONS):
            assert heading == expected

    def test_parses_single_section(self):
        content = "## Purpose\nThis is content.\nMore content.\n"
        sections = _parse_sections(content)
        assert len(sections) == 1
        assert sections[0][0] == "Purpose"
        assert _non_blank_count(sections[0][2]) == 2

    def test_parses_empty_file(self):
        sections = _parse_sections("")
        assert sections == []

    def test_parses_no_headings(self):
        sections = _parse_sections("Just text.\nNo headings.\n")
        assert sections == []

    def test_parses_h1_and_h3_not_h2(self):
        content = "# Title\n## Real Section\ncontent\n### Subheading\nmore\n"
        sections = _parse_sections(content)
        assert len(sections) == 1
        assert sections[0][0] == "Real Section"

    def test_content_after_last_heading(self):
        content = "## One\na\nb\n## Two\nc\nd\n"
        sections = _parse_sections(content)
        assert len(sections) == 2
        assert sections[0][0] == "One"
        assert _non_blank_count(sections[0][2]) == 2
        assert sections[1][0] == "Two"
        assert _non_blank_count(sections[1][2]) == 2


class TestNonBlankCount:
    def test_all_non_blank(self):
        assert _non_blank_count(["a", "b", "c"]) == 3

    def test_some_blank(self):
        assert _non_blank_count(["a", "", "b", "  ", "c"]) == 3

    def test_all_blank(self):
        assert _non_blank_count(["", "  ", "\t"]) == 0

    def test_empty_list(self):
        assert _non_blank_count([]) == 0


class TestValidSpec:
    def test_valid_spec_passes(self):
        report = _run_checker(VALID_SPEC)
        assert report.passed
        assert report.findings == []


class TestMissingSection:
    def test_missing_last_section(self):
        lines = VALID_SPEC.split("\n")
        out_idx = None
        for i, line in enumerate(lines):
            if line.strip() == "## Out of scope":
                out_idx = i
                break
        if out_idx is not None:
            content = "\n".join(lines[:out_idx])
            report = _run_checker(content)
            assert not report.passed
            msgs = _findings(report)
            assert any("Out of scope" in m for m in msgs)

    def test_missing_first_section(self):
        lines = VALID_SPEC.split("\n")
        purpose_idx = None
        next_idx = None
        for i, line in enumerate(lines):
            if line.strip() == "## Purpose":
                purpose_idx = i
            if line.strip() == "## Anatomy" and purpose_idx is not None:
                next_idx = i
                break
        if purpose_idx is not None and next_idx is not None:
            content = "\n".join(lines[:purpose_idx] + lines[next_idx:])
            report = _run_checker(content)
            assert not report.passed
            msgs = _findings(report)
            assert any("Purpose" in m for m in msgs)

    def test_no_sections_at_all(self):
        report = _run_checker("# Just a title\n\nNo H2 sections here.\n")
        assert not report.passed
        msgs = _findings(report)
        assert any("no ## sections found" in m for m in msgs)


class TestMisorderedSection:
    def test_anatomy_before_purpose(self):
        lines = VALID_SPEC.split("\n")
        purpose_idx = None
        anatomy_idx = None
        for i, line in enumerate(lines):
            if line.strip() == "## Purpose":
                purpose_idx = i
            elif line.strip() == "## Anatomy":
                anatomy_idx = i
        if purpose_idx is not None and anatomy_idx is not None:
            swapped = list(lines)
            swapped[purpose_idx], swapped[anatomy_idx] = (
                swapped[anatomy_idx],
                swapped[purpose_idx],
            )
            report = _run_checker("\n".join(swapped))
            assert not report.passed
            msgs = _findings(report)
            assert any("expected" in m and "got" in m for m in msgs)


class TestEmptySection:
    def test_empty_section_fails(self):
        lines = VALID_SPEC.split("\n")
        for i, line in enumerate(lines):
            if line.strip() == "## Purpose":
                next_h2 = None
                for j in range(i + 1, len(lines)):
                    if lines[j].startswith("## "):
                        next_h2 = j
                        break
                if next_h2 is not None:
                    modified = list(lines)
                    modified[i] = "## Purpose"
                    for k in range(i + 1, next_h2):
                        modified[k] = ""
                    report = _run_checker("\n".join(modified))
                    assert not report.passed
                    msgs = _findings(report)
                    assert any("empty" in m for m in msgs)
                break


class TestUnrecognisedSection:
    def test_nonexistent_section_name(self):
        lines = VALID_SPEC.split("\n")
        for i, line in enumerate(lines):
            if line.strip() == "## Purpose":
                lines[i] = "## Foobar"
                break
        report = _run_checker("\n".join(lines))
        assert not report.passed
        msgs = _findings(report)
        assert any("unrecognised" in m for m in msgs)


class TestExtraSection:
    def test_extra_section_beyond_11(self):
        content = VALID_SPEC + "\n## Extra Section\nShould not be here.\n"
        report = _run_checker(content)
        assert not report.passed
        msgs = _findings(report)
        assert any("extra section" in m for m in msgs)


class TestFileErrors:
    def test_nonexistent_file(self, tmp_path):
        checker = SpecValidate(
            changed_files=[tmp_path / "spec.md"], stage="pre-commit"
        )
        report = checker.run()
        assert not report.passed
        msgs = _findings(report)
        assert any("Could not read" in m for m in msgs)

    def test_no_matching_files(self):
        checker = SpecValidate(changed_files=[], stage="pre-commit")
        report = checker.run()
        assert report.passed
        assert report.findings == []


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "spec_validate" in names

    def test_checker_has_correct_stages(self):
        assert "pre-commit" in SpecValidate.stages
        assert "commit-msg" not in SpecValidate.stages
        assert "pre-push" not in SpecValidate.stages

    def test_checker_has_file_globs(self):
        assert len(SpecValidate.file_globs) > 0
        assert any("spec.md" in g for g in SpecValidate.file_globs)
