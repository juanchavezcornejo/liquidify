"""Unit tests for scripts/checks/providers_wrap_stories.py (LQ-534)."""

from pathlib import Path

from scripts.checks.providers_wrap_stories import ProvidersWrapStories

REPO_ROOT = Path(__file__).resolve().parent.parent


def _run(tmp_path: Path, content: str) -> list:
    d = tmp_path / "app" / ".storybook"
    d.mkdir(parents=True)
    src = d / "preview.ts"
    src.write_text(content)
    return ProvidersWrapStories(changed_files=[], stage="pre-commit").run([src])


def test_registered_decorator_passes(tmp_path):
    content = "const preview = { decorators: [glassRootDecorator, labDecorator] }\nexport default preview\n"
    assert _run(tmp_path, content) == []


def test_missing_provider_decorator_is_flagged(tmp_path):
    content = "const preview = { decorators: [labDecorator] }\nexport default preview\n"
    reports = _run(tmp_path, content)
    assert len(reports) == 1
    assert "glassRootDecorator" in reports[0].message


def test_no_decorators_array_is_flagged(tmp_path):
    content = "const preview = { parameters: {} }\nexport default preview\n"
    reports = _run(tmp_path, content)
    assert len(reports) == 1


def test_scope_is_storybook_preview_only():
    checker = ProvidersWrapStories(changed_files=[], stage="pre-commit")
    assert checker.matches(Path("apps/playground/.storybook/preview.ts")) is True
    assert checker.matches(Path("apps/playground/src/stories/Engine.stories.tsx")) is False


def test_real_preview_registers_the_provider_decorator():
    checker = ProvidersWrapStories(changed_files=[], stage="pre-commit")
    preview = REPO_ROOT / "apps/playground/.storybook/preview.ts"
    reports = checker.run([preview])
    assert reports == [], [r.message for r in reports]
