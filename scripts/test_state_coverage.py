"""Unit tests for scripts/checks/state_coverage.py · LQ-702."""
from pathlib import Path

from scripts.checks.state_coverage import StateCoverage

COMP = "packages/@liquidify/react/src/components"

SPEC = (
    "## States\n"
    "| State | Behaviour |\n"
    "|-------|-----------|\n"
    "| `off` | resting |\n"
    "| `on` | active |\n"
    "| `disabled` | dimmed |\n"
)


def _run(files: dict[str, str], tmp_path: Path):
    paths = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return StateCoverage(changed_files=paths, stage="pre-push").run()


class TestMetadata:
    def test_metadata(self) -> None:
        assert StateCoverage.name == "state_coverage"
        assert StateCoverage.stages == ["pre-push"]
        assert StateCoverage.severity == "warning"


class TestCoverage:
    def test_all_states_covered_has_no_findings(self, tmp_path: Path) -> None:
        test = 'it("off, on, disabled", () => {})\n'
        r = _run({f"{COMP}/toggle/spec.md": SPEC, f"{COMP}/toggle/toggle.test.tsx": test}, tmp_path)
        assert r.findings == []

    def test_missing_state_warns_without_blocking(self, tmp_path: Path) -> None:
        test = 'it("off and on only", () => {})\n'
        r = _run({f"{COMP}/toggle/spec.md": SPEC, f"{COMP}/toggle/toggle.test.tsx": test}, tmp_path)
        # `disabled` is uncovered → a warning, but warnings do not fail the report.
        assert r.passed
        assert any("disabled" in f.message for f in r.findings)
        assert all(f.severity == "warning" for f in r.findings)

    def test_data_attribute_counts_as_coverage(self, tmp_path: Path) -> None:
        e2e = 'await expect(el).toHaveAttribute("data-disabled")\n// off on\n'
        files = {f"{COMP}/toggle/spec.md": SPEC, f"{COMP}/toggle/toggle.e2e.spec.ts": e2e}
        r = _run(files, tmp_path)
        assert all("disabled" not in f.message for f in r.findings)


class TestSpecOnlyComponentExempt:
    def test_parked_spec_only_component_is_skipped(self, tmp_path: Path) -> None:
        """A parked component folder holding only spec.md (no .tsx
        implementation) has no tests that COULD cover its states — a docs-only
        change there must not warn."""
        report = _run({f"{COMP}/panel/spec.md": SPEC}, tmp_path)
        assert report.passed
        assert report.findings == []

    def test_component_with_implementation_still_warns(self, tmp_path: Path) -> None:
        report = _run(
            {
                f"{COMP}/panel/spec.md": SPEC,
                f"{COMP}/panel/panel.tsx": "export const Panel = () => null\n",
            },
            tmp_path,
        )
        assert len(report.findings) == 3


class TestTransitionMatrix:
    """A `## States` section also carries the transition matrix.

    Its first column holds the FROM state, so the same row regex reads it —
    including the `From` header and the `any` wildcard that stands for "every
    state". Neither is a state a test could assert, and `any` is what rejected
    a real push: the gate runs `--strict`, so the warning became a hard error.
    """

    MATRIX = (
        "## States\n"
        "| State | Behaviour |\n"
        "|-------|-----------|\n"
        "| `idle` | resting |\n"
        "| `disabled` | dimmed |\n"
        "\n"
        "Full transition matrix (every edge):\n"
        "\n"
        "| From | Event | To | Side effect |\n"
        "|------|-------|----|-------------|\n"
        "| `idle` | `Tab` in | `idle` | — |\n"
        "| `any` | `disabled` prop → `true` | `disabled` | natively disabled |\n"
    )

    def test_wildcard_and_header_rows_are_not_states(self, tmp_path: Path) -> None:
        test = 'it("idle and disabled", () => {})\n'
        r = _run(
            {f"{COMP}/color-picker/spec.md": self.MATRIX, f"{COMP}/color-picker/color-picker.test.tsx": test},
            tmp_path,
        )
        assert r.findings == []

    def test_a_real_uncovered_state_still_warns(self, tmp_path: Path) -> None:
        # The skip list must not blind the checker to a genuine gap.
        test = 'it("idle only", () => {})\n'
        r = _run(
            {f"{COMP}/color-picker/spec.md": self.MATRIX, f"{COMP}/color-picker/color-picker.test.tsx": test},
            tmp_path,
        )
        assert [f for f in r.findings if "disabled" in f.message]
