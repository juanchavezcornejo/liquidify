"""Unit tests for scripts/checks/tsdoc_presence.py."""

import tempfile
from pathlib import Path
from unittest.mock import patch

import pytest

from scripts.checks.tsdoc_presence import TsdocPresence
from scripts.lib.report import CheckReport


def _run_checker(files, tsdoc_blocks=None):
    """Create a TsdocPresence with mocked _run_tsdoc_parse and _is_index_ts."""
    if tsdoc_blocks is None:
        tsdoc_blocks = {}

    def fake_parse(self, fp):
        key = str(fp)
        if key in tsdoc_blocks:
            return {"file": key, "blocks": tsdoc_blocks[key]}
        return {"file": key, "blocks": []}

    with patch.object(TsdocPresence, "_run_tsdoc_parse", fake_parse), \
         patch.object(TsdocPresence, "_is_index_ts", lambda self, p: True):
        checker = TsdocPresence(changed_files=files, stage="pre-commit")
        return checker.run()


_VALID_FILE = """/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */
import { Button } from './button';

/**
 * The primary action button.
 */
export function hello(): string { return "hello"; }
"""

_MISSING_FILE = """/**
 * Short TSDoc.
 */
import { Button } from './button';
export function hello(): string { return "hello"; }
"""

_NO_EXPORT_DOC = """/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */
import { Button } from './button';
export function hello(): string { return "hello"; }
"""

_NO_FILE_DOC = """import { Button } from './button';

/**
 * The primary action button.
 */
export function hello(): string { return "hello"; }
"""

_BARE_REEXPORTS = """/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */
export * from './button';
export { Button } from './button';
export type { ButtonProps } from './button';

/**
 * The primary action button.
 */
export function hello(): string { return "hello"; }
"""

_MULTI_EXPORTS_DOC = """/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */

/**
 * The primary action button.
 */
export function hello(): string { return "hello"; }

/**
 * Button style variant.
 */
export type Variant = 'primary' | 'secondary';

/**
 * Button configuration interface.
 */
export interface Config { variant: Variant; }

/**
 * Button state enumeration.
 */
export enum State { Idle, Loading }

/**
 * Default configuration value.
 */
export const DEFAULT: Config = { variant: 'primary' };
"""

_MULTI_MISSING = """/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */

/**
 * The primary action button.
 */
export function hello(): string { return "hello"; }
export type Variant = 'primary' | 'secondary';
export interface Config { variant: Variant; }
"""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _write_temp(content: str) -> Path:
    f = tempfile.NamedTemporaryFile(mode="w", suffix=".ts", delete=False)
    f.write(content)
    f.flush()
    return Path(f.name)


# ---------------------------------------------------------------------------
# Test cases
# ---------------------------------------------------------------------------


class TestValidFiles:
    def test_file_level_and_export_documented(self):
        p = _write_temp(_VALID_FILE)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "hello", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()

    def test_bare_reexports_not_flagged(self):
        p = _write_temp(_BARE_REEXPORTS)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 13, "symbol": "hello", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()

    def test_all_exports_documented(self):
        p = _write_temp(_MULTI_EXPORTS_DOC)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "hello", "present": True, "syntaxErrors": []},
                        {"line": 15, "symbol": "Variant", "present": True, "syntaxErrors": []},
                        {"line": 20, "symbol": "Config", "present": True, "syntaxErrors": []},
                        {"line": 25, "symbol": "State", "present": True, "syntaxErrors": []},
                        {"line": 30, "symbol": "DEFAULT", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()

    def test_no_index_files_returns_clean(self):
        report = _run_checker([])
        assert report.passed
        assert len(report.findings) == 0


class TestFileLevelTsdoc:
    def test_missing_file_level(self):
        p = _write_temp(_NO_FILE_DOC)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 3, "symbol": "hello", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert not report.passed
            assert any("file-level TSDoc missing" in f.message for f in report.findings)
        finally:
            p.unlink()

    def test_short_file_level(self):
        p = _write_temp(_MISSING_FILE)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 5, "symbol": "hello", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert not report.passed
            assert any("non-blank lines" in f.message for f in report.findings)
        finally:
            p.unlink()


class TestExportTsdoc:
    def test_export_missing_tsdoc(self):
        p = _write_temp(_NO_EXPORT_DOC)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert not report.passed
            findings = [f for f in report.findings if "missing TSDoc" in f.message]
            assert len(findings) >= 1
        finally:
            p.unlink()

    def test_multiple_missing_exports(self):
        p = _write_temp(_MULTI_MISSING)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "hello", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert not report.passed
            missing = [f for f in report.findings if "missing TSDoc" in f.message]
            assert len(missing) == 2
        finally:
            p.unlink()

    def test_error_message_format(self):
        p = _write_temp(_NO_EXPORT_DOC)
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            missing = [f for f in report.findings if "missing TSDoc" in f.message]
            assert len(missing) >= 1
            msg = missing[0].message
            assert str(p) in msg
            assert "hello" in msg
            assert "missing TSDoc" in msg
        finally:
            p.unlink()


class TestExemptions:
    def test_reexports_not_counted(self):
        p = _write_temp("""/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */
export * from './button';
export { Button } from './button';
export type { ButtonProps } from './button';
""")
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()

    def test_export_const_with_tsdoc(self):
        p = _write_temp("""/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */

/**
 * Default configuration value.
 */
export const DEFAULT = { variant: 'primary' };
""")
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "DEFAULT", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()

    def test_export_class_with_tsdoc(self):
        p = _write_temp("""/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */

/**
 * A glass material surface component.
 */
export class GlassSurface {}
""")
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "GlassSurface", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()

    def test_export_enum_with_tsdoc(self):
        p = _write_temp("""/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */

/**
 * Button state enumeration.
 */
export enum State { Idle, Loading }
""")
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "State", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()

    def test_export_interface_with_tsdoc(self):
        p = _write_temp("""/**
 * A component library rendering Liquid Glass.
 *
 * Provides the material surface primitives.
 *
 * @packageDocumentation
 */

/**
 * Button configuration interface.
 */
export interface Config { variant: string; }
""")
        try:
            report = _run_checker(
                [p],
                tsdoc_blocks={
                    str(p): [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "Config", "present": True, "syntaxErrors": []},
                    ]
                },
            )
            assert report.passed
        finally:
            p.unlink()


class TestParseFailure:
    def test_parse_returns_none_reports_error_not_missing_tsdoc(self):
        with patch.object(TsdocPresence, "_run_tsdoc_parse", lambda self, fp: None), \
             patch.object(TsdocPresence, "_is_index_ts", lambda self, p: True):
            p = _write_temp(_VALID_FILE)
            try:
                checker = TsdocPresence(changed_files=[p], stage="pre-commit")
                report = checker.run()
                assert not report.passed
                findings = [f for f in report.findings if "parse failed" in f.message]
                assert len(findings) == 1
                assert str(p) in findings[0].message
            finally:
                p.unlink()

    def test_parse_failure_does_not_flag_missing_tsdoc(self):
        with patch.object(TsdocPresence, "_run_tsdoc_parse", lambda self, fp: None), \
             patch.object(TsdocPresence, "_is_index_ts", lambda self, p: True):
            p = _write_temp(_NO_FILE_DOC)
            try:
                checker = TsdocPresence(changed_files=[p], stage="pre-commit")
                report = checker.run()
                findings = [f for f in report.findings if "missing TSDoc" in f.message or "file-level TSDoc missing" in f.message]
                assert len(findings) == 0
            finally:
                p.unlink()

    def test_parse_none_still_runs_other_files(self):
        with patch.object(TsdocPresence, "_run_tsdoc_parse") as mock_parse, \
             patch.object(TsdocPresence, "_is_index_ts", lambda self, p: True):
            p_bad = _write_temp(_VALID_FILE)
            p_good = _write_temp(_VALID_FILE)
            try:
                mock_parse.side_effect = lambda fp: (
                    None if str(fp) == str(p_bad) else
                    {"file": str(fp), "blocks": [
                        {"line": 1, "symbol": "", "present": True, "syntaxErrors": []},
                        {"line": 10, "symbol": "hello", "present": True, "syntaxErrors": []},
                    ]}
                )
                checker = TsdocPresence(changed_files=[p_bad, p_good], stage="pre-commit")
                report = checker.run()
                assert not report.passed
                assert any("parse failed" in f.message for f in report.findings)
                assert not any("missing TSDoc" in f.message for f in report.findings if str(p_good) in f.message)
            finally:
                p_bad.unlink()
                p_good.unlink()


class TestDiscovery:
    def test_checker_discoverable(self):
        from scripts.check import discover_checkers
        found = discover_checkers()
        names = [c.name for c in found]
        assert "tsdoc_presence" in names

    def test_checker_stages(self):
        assert "pre-commit" in TsdocPresence.stages
        assert "pre-push" not in TsdocPresence.stages
        assert "commit-msg" not in TsdocPresence.stages

    def test_checker_name(self):
        assert TsdocPresence.name == "tsdoc_presence"
