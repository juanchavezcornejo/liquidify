"""Unit tests for scripts/checks/backdrop_prop_guard.py · LQ-519 (§24.4)."""
from pathlib import Path

from scripts.checks.backdrop_prop_guard import BackdropPropGuard


def _run(files: dict[str, str], tmp_path: Path) -> "object":
    paths: list[Path] = []
    for rel, content in files.items():
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        paths.append(p)
    checker = BackdropPropGuard(changed_files=paths, stage="pre-commit")
    return checker.run()


class TestMetadata:
    def test_checker_metadata(self) -> None:
        assert BackdropPropGuard.name == "backdrop_prop_guard"
        assert BackdropPropGuard.stages == ["pre-commit"]


class TestBanned:
    def test_src_prop_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/hero.tsx": '<Backdrop src="/bg.jpg" type="high">{x}</Backdrop>\n'},
            tmp_path,
        )
        assert not r.passed

    def test_source_prop_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {"apps/playground/src/page.tsx": "<Backdrop source={video}>{x}</Backdrop>\n"},
            tmp_path,
        )
        assert not r.passed

    def test_multiline_open_tag_blocked(self, tmp_path: Path) -> None:
        r = _run(
            {
                "packages/@liquidify/react/src/hero.tsx": (
                    '<Backdrop\n  type="high"\n  src="/bg.jpg"\n>{x}</Backdrop>\n'
                )
            },
            tmp_path,
        )
        assert not r.passed


class TestAllowed:
    def test_type_only_passes(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/hero.tsx": '<Backdrop type="high">{x}</Backdrop>\n'},
            tmp_path,
        )
        assert r.passed

    def test_bare_backdrop_passes(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/hero.tsx": "<Backdrop>{x}</Backdrop>\n"},
            tmp_path,
        )
        assert r.passed

    def test_img_src_elsewhere_passes(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/react/src/hero.tsx": '<img src="/bg.jpg" />\n<Backdrop type="low">{x}</Backdrop>\n'},
            tmp_path,
        )
        assert r.passed

    def test_test_files_exempt(self, tmp_path: Path) -> None:
        r = _run(
            {"packages/@liquidify/glass/src/Backdrop.test.tsx": '// <Backdrop src=…> must be rejected\n'},
            tmp_path,
        )
        assert r.passed
