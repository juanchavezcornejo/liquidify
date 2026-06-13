"""Unit tests for scripts/load_bible.py · LQ-626."""

from scripts.load_bible import REPO_ROOT, bible_files, render


class TestSelection:
    def test_includes_every_bible_section_and_adr(self) -> None:
        names = [f.name for f in bible_files()]
        assert any(n.startswith("s01-") for n in names)
        assert any(n.startswith("s24-") for n in names)
        # 24 numbered bible sections + the 20 ADRs (floor — the canon only grows).
        assert sum(1 for n in names if n[:1] == "s" and n.endswith(".md")) >= 24
        assert sum(1 for f in bible_files() if "/adr/" in f.as_posix()) >= 20

    def test_only_reads_docs_never_notion(self) -> None:
        # Canon = docs/ only. The loader never fetches Notion tickets.
        for f in bible_files():
            assert "/docs/" in f.as_posix()


class TestRender:
    def test_contains_each_file_verbatim_with_a_path_marker(self) -> None:
        out = render()
        for f in bible_files():
            rel = f.relative_to(REPO_ROOT).as_posix()
            assert f"===== {rel} =====" in out
            assert f.read_text(encoding="utf-8") in out
