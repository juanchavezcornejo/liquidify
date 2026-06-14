"""Unit tests for scripts/checks/coverage_ignore_reason.py (ADR-0002, LQ-534).

The 100% line floor (ADR-0002) is only honest if every coverage-ignore
directive — ``v8 ignore``, ``c8 ignore`` or ``istanbul ignore`` — carries a
justification. A bare ``/* v8 ignore next */`` silently excludes a line from
the floor with no record of *why* it is unreachable, which is exactly the
coverage-theater the mutation probe is meant to defeat. This checker rejects
any coverage-ignore directive that does not spell out a reason.
"""

from pathlib import Path

from scripts.checks.coverage_ignore_reason import CoverageIgnoreReason


def _run(tmp_path: Path, content: str, name: str = "probe.ts") -> list:
    src = tmp_path / "packages" / "@liquidify" / "glass" / "src" / name
    src.parent.mkdir(parents=True, exist_ok=True)
    src.write_text(content)
    return CoverageIgnoreReason(changed_files=[], stage="pre-commit").run([src])


# ---------------------------------------------------------------------------
# Passing cases — a reason is present.
# ---------------------------------------------------------------------------

def test_parenthetical_reason_passes(tmp_path):
    css = "/* v8 ignore next (SSR guard — no document on the server) */\n"
    assert _run(tmp_path, css) == []


def test_double_dash_reason_passes(tmp_path):
    css = "/* v8 ignore next -- unreachable defensive branch */\n"
    assert _run(tmp_path, css) == []


def test_colon_reason_passes(tmp_path):
    css = "/* istanbul ignore next: preact-only path */\n"
    assert _run(tmp_path, css) == []


def test_reason_with_count_passes(tmp_path):
    css = "/* v8 ignore next 7 (browser-only resize observer fallback) */\n"
    assert _run(tmp_path, css) == []


def test_start_stop_with_reason_passes(tmp_path):
    css = (
        "/* c8 ignore start -- third-party shim, covered by its own suite */\n"
        "doStuff()\n"
        "/* c8 ignore stop -- end third-party shim */\n"
    )
    assert _run(tmp_path, css) == []


def test_no_directive_passes(tmp_path):
    css = "export function f() {\n  return 1\n}\n"
    assert _run(tmp_path, css) == []


# ---------------------------------------------------------------------------
# Failing cases — bare directive, no reason.
# ---------------------------------------------------------------------------

def test_bare_v8_ignore_next_is_flagged(tmp_path):
    css = "  /* v8 ignore next */\n  if (typeof document === 'undefined') return\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "v8 ignore next" in reports[0].message
    assert reports[0].line == 1


def test_bare_directive_with_count_is_flagged(tmp_path):
    css = "  /* v8 ignore next 3 */\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1
    assert "v8 ignore next 3" in reports[0].message


def test_bare_istanbul_ignore_is_flagged(tmp_path):
    css = "/* istanbul ignore next */\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1


def test_empty_parenthetical_is_flagged(tmp_path):
    css = "/* v8 ignore next () */\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1


def test_dash_with_no_words_is_flagged(tmp_path):
    css = "/* v8 ignore next -- */\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1


def test_line_comment_bare_directive_is_flagged(tmp_path):
    css = "// v8 ignore next\nconst x = 1\n"
    reports = _run(tmp_path, css)
    assert len(reports) == 1


def test_multiple_bare_directives_each_flagged(tmp_path):
    css = (
        "/* v8 ignore next */\n"
        "const a = 1\n"
        "/* c8 ignore next */\n"
        "const b = 2\n"
    )
    reports = _run(tmp_path, css)
    assert len(reports) == 2
    assert {r.line for r in reports} == {1, 3}


# ---------------------------------------------------------------------------
# Scope.
# ---------------------------------------------------------------------------

def test_test_file_is_out_of_scope(tmp_path):
    # Coverage-ignore in a test file is not a floor concern.
    reports = _run(tmp_path, "/* v8 ignore next */\n", name="probe.test.ts")
    assert reports == []


def test_non_src_file_out_of_scope(tmp_path):
    f = tmp_path / "packages" / "@liquidify" / "glass" / "vite.config.ts"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text("/* v8 ignore next */\n")
    reports = CoverageIgnoreReason(changed_files=[], stage="pre-commit").run([f])
    assert reports == []
