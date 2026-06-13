"""Unit tests for scripts/checks/engine_css_svg_only.py · LQ-517 (ADR-0011)."""
from pathlib import Path

from scripts.checks.engine_css_svg_only import EngineCssSvgOnly


def _run(files: list[str], tmp_path: Path | None = None, contents: dict[str, str] | None = None) -> "object":
    paths: list[Path] = []
    for f in files:
        if tmp_path is not None and contents is not None and f in contents:
            p = tmp_path / f
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(contents[f], encoding="utf-8")
            paths.append(p)
        else:
            paths.append(Path(f))
    checker = EngineCssSvgOnly(changed_files=paths, stage="pre-commit")
    return checker.run()


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert EngineCssSvgOnly.name == "engine_css_svg_only"
        assert EngineCssSvgOnly.stages == ["pre-commit"]


class TestBannedPaths:
    def test_l4_layer_path_blocked(self) -> None:
        # Path ban needs no content read — the location itself is the violation.
        r = _run(["packages/@liquidify/glass/src/layers/l4/L4Canvas.tsx"])
        assert not r.passed
        assert any(f.checker == "engine_css_svg_only" for f in r.findings)

    def test_glsl_file_blocked(self) -> None:
        r = _run(["packages/@liquidify/glass/src/shaders/lens.glsl"])
        assert not r.passed


class TestBannedContent:
    def test_webgl_context_blocked(self, tmp_path: Path) -> None:
        f = "packages/@liquidify/glass/src/probe.ts"
        r = _run([f], tmp_path, {f: 'const gl = canvas.getContext("webgl")\n'})
        assert not r.passed

    def test_webgl2_blocked(self, tmp_path: Path) -> None:
        f = "packages/@liquidify/glass/src/probe.ts"
        r = _run([f], tmp_path, {f: 'canvas.getContext("webgl2")\n'})
        assert not r.passed

    def test_uppercase_webgl_blocked(self, tmp_path: Path) -> None:
        f = "packages/@liquidify/glass/src/notes.ts"
        r = _run([f], tmp_path, {f: "// WebGL render pass\n"})
        assert not r.passed

    def test_glsl_mention_blocked(self, tmp_path: Path) -> None:
        f = "packages/@liquidify/glass/src/shader-builder.ts"
        r = _run([f], tmp_path, {f: "const src = buildGlslSource()\n"})
        assert not r.passed

    def test_finding_carries_line_number(self, tmp_path: Path) -> None:
        f = "packages/@liquidify/glass/src/probe.ts"
        r = _run([f], tmp_path, {f: "// fine\nconst x = WEBGL_lose_context\n"})
        assert not r.passed
        assert r.findings[0].line == 2


class TestAllowedPaths:
    def test_clean_engine_file_passes(self, tmp_path: Path) -> None:
        f = "packages/@liquidify/glass/src/useGlass.ts"
        r = _run([f], tmp_path, {f: "export const useGlass = () => null\n"})
        assert r.passed

    def test_test_files_exempt(self, tmp_path: Path) -> None:
        # Tests may reference the vocabulary to assert its absence.
        f = "packages/@liquidify/glass/src/useGlass.test.ts"
        r = _run([f], tmp_path, {f: 'expect(source).not.toContain("webgl")\n'})
        assert r.passed

    def test_outside_packages_ignored(self, tmp_path: Path) -> None:
        f = "docs/s24-glass-component-library.md"
        r = _run([f], tmp_path, {f: "WebGL is dropped (D2)\n"})
        assert r.passed

    def test_no_files_passes(self) -> None:
        r = _run([])
        assert r.passed
