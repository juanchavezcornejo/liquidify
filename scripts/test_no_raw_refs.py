"""Unit tests for scripts/checks/no_raw_refs.py."""

from pathlib import Path

from scripts.checks.no_raw_refs import (
    FORBIDDEN_PATH_PATTERNS,
    NoRawRefs,
    _content_signature,
    _path_forbidden,
)


def _run(monkeypatch, tmp_path, files: list[Path]) -> list:
    monkeypatch.chdir(tmp_path)
    checker = NoRawRefs(changed_files=files, stage="pre-commit")
    return checker.run(files)


class TestPathPatterns:
    def test_tmp_refs_root(self):
        assert _path_forbidden("tmp/refs/button.md") is not None

    def test_tmp_refs_nested(self):
        assert _path_forbidden("tmp/refs/nested/x.md") is not None

    def test_figma_json_suffix(self):
        assert _path_forbidden("docs/button-figma.json") is not None

    def test_refs_cache_dir(self):
        assert _path_forbidden("packages/foo/refs-cache/raw.md") is not None

    def test_hig_raw_dir(self):
        assert _path_forbidden("docs/hig-raw/button.md") is not None

    def test_hig_raw_suffix(self):
        assert _path_forbidden("notes/button-hig-raw.md") is not None

    def test_unrelated_path(self):
        assert _path_forbidden("packages/@liquidify/react/src/Button.tsx") is None

    def test_legit_spec(self):
        assert _path_forbidden("docs/components/button/spec.md") is None

    def test_pattern_set_non_empty(self):
        assert len(FORBIDDEN_PATH_PATTERNS) >= 4


class TestContentSignatures:
    def test_md_with_bundle_header_and_fetched(self):
        text = "# Button reference bundle\nFetched: 2026-05-01\nSources:\n- url\n"
        sig = _content_signature(Path("docs/x.md"), text)
        assert sig is not None
        assert "bundle header" in sig

    def test_md_with_section_pair_apple_react(self):
        text = "## Apple HIG\nstuff\n## React / web\nmore\n"
        sig = _content_signature(Path("spec.md"), text)
        assert sig is not None
        assert "section pair" in sig

    def test_md_with_section_pair_apple_aria(self):
        text = "## Apple HIG\nstuff\n## WAI-ARIA\nmore\n"
        sig = _content_signature(Path("spec.md"), text)
        assert sig is not None

    def test_md_normal_spec_passes(self):
        text = "# Button\n\nButton is a primary action element.\n"
        assert _content_signature(Path("spec.md"), text) is None

    def test_md_only_one_section_passes(self):
        text = "## Apple HIG\nguidance\n"
        assert _content_signature(Path("spec.md"), text) is None

    def test_json_with_figma_keys(self):
        text = '{"platform": "ios", "radii": {}, "effects": []}'
        sig = _content_signature(Path("x.json"), text)
        assert sig is not None
        assert "figma-extractor" in sig

    def test_json_partial_keys_passes(self):
        text = '{"platform": "ios", "radii": {}}'
        assert _content_signature(Path("x.json"), text) is None

    def test_tsx_no_signature_attempted(self):
        text = "## Apple HIG\n## React / web\n"
        assert _content_signature(Path("Button.tsx"), text) is None


class TestCheckerRun:
    def test_clean_set(self, monkeypatch, tmp_path):
        f = tmp_path / "packages/foo/src/Button.tsx"
        f.parent.mkdir(parents=True)
        f.write_text("export const Button = () => null\n")
        reports = _run(monkeypatch, tmp_path,
                       [Path("packages/foo/src/Button.tsx")])
        assert reports == []

    def test_forbidden_path_fails(self, monkeypatch, tmp_path):
        f = tmp_path / "tmp/refs/button.md"
        f.parent.mkdir(parents=True)
        f.write_text("# Button reference bundle\n")
        reports = _run(monkeypatch, tmp_path, [Path("tmp/refs/button.md")])
        assert len(reports) == 1
        assert reports[0].severity == "error"
        assert "raw reference bundle path" in reports[0].message

    def test_figma_json_path_fails(self, monkeypatch, tmp_path):
        f = tmp_path / "docs/button-figma.json"
        f.parent.mkdir(parents=True)
        f.write_text("{}")
        reports = _run(monkeypatch, tmp_path,
                       [Path("docs/button-figma.json")])
        assert len(reports) == 1
        assert reports[0].severity == "error"

    def test_bundle_signature_in_spec(self, monkeypatch, tmp_path):
        f = tmp_path / "docs/components/button/spec.md"
        f.parent.mkdir(parents=True)
        f.write_text(
            "# Button reference bundle\n"
            "Fetched: 2026-05-01\n"
            "## Apple HIG\n"
            "stuff\n"
        )
        reports = _run(monkeypatch, tmp_path,
                       [Path("docs/components/button/spec.md")])
        assert len(reports) == 1
        assert "signature found" in reports[0].message

    def test_normal_spec_passes(self, monkeypatch, tmp_path):
        f = tmp_path / "docs/components/button/spec.md"
        f.parent.mkdir(parents=True)
        f.write_text("# Button\n\nA primary action element.\n")
        reports = _run(monkeypatch, tmp_path,
                       [Path("docs/components/button/spec.md")])
        assert reports == []

    def test_binary_file_skipped(self, monkeypatch, tmp_path):
        f = tmp_path / "asset.png"
        f.write_bytes(b"\x89PNG\r\n\x1a\n\x00\x00")
        reports = _run(monkeypatch, tmp_path, [Path("asset.png")])
        assert reports == []

    def test_missing_file_silent(self, monkeypatch, tmp_path):
        monkeypatch.chdir(tmp_path)
        reports = _run(monkeypatch, tmp_path, [Path("does/not/exist.md")])
        assert reports == []
