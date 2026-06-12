"""Unit tests for scripts/checks/no_capture.py · LQ-520 (ADR-0011, D1)."""
from pathlib import Path

from scripts.checks.no_capture import NoCapture


def _run(files: dict[str, str], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    return NoCapture(changed_files=paths, stage="pre-commit").run()


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert NoCapture.name == "no_capture"
        assert NoCapture.stages == ["pre-commit"]


class TestBanned:
    def test_getdisplaymedia_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/x.ts": "navigator.mediaDevices.getDisplayMedia()\n"}, tmp_path)
        assert not r.passed

    def test_html2canvas_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/x.ts": 'import html2canvas from "html2canvas"\n'}, tmp_path)
        assert not r.passed

    def test_todataurl_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/x.ts": "const u = canvas.toDataURL()\n"}, tmp_path)
        assert not r.passed

    def test_capturestream_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/x.ts": "el.captureStream()\n"}, tmp_path)
        assert not r.passed

    def test_offscreencanvas_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/x.ts": "new OffscreenCanvas(1, 1)\n"}, tmp_path)
        assert not r.passed

    def test_getcontext_2d_blocked(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/x.ts": 'canvas.getContext("2d")\n'}, tmp_path)
        assert not r.passed


class TestAllowed:
    def test_clean_engine_file_passes(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/useGlass.ts": "export const x = 1\n"}, tmp_path)
        assert r.passed

    def test_test_files_exempt(self, tmp_path: Path) -> None:
        r = _run({"packages/@liquidify/glass/src/x.test.ts": 'expect(s).not.toContain("toDataURL")\n'}, tmp_path)
        assert r.passed

    def test_outside_scope_ignored(self, tmp_path: Path) -> None:
        r = _run({"apps/playground/src/x.ts": "canvas.toDataURL()\n"}, tmp_path)
        assert r.passed
