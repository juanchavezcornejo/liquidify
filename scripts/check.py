#!/usr/bin/env python3
"""
Hook orchestrator — dispatches to individual checkers based on --stage.

Usage:
    python scripts/check.py --stage pre-commit [--strict] [--paths ...] [--json]
    python scripts/check.py --stage commit-msg [--strict] [--json]
    python scripts/check.py --stage pre-push [--strict] [--paths ...] [--json]
"""

import argparse
import inspect
import json
import os
import pkgutil
import sys
from pathlib import Path

from scripts.checks._base import REGISTRY
from scripts.lib import git
from scripts.lib.report import CheckReport, Report


def discover_checkers() -> list[type]:
    """Import all checker modules so they self-register via __init_subclass__."""
    checks_dir = Path(__file__).parent / "checks"
    for _, modname, _ in pkgutil.iter_modules([str(checks_dir)]):
        if modname.startswith("_"):
            continue
        try:
            __import__(f"scripts.checks.{modname}")
        except Exception as e:
            print(
                f"[check.py] Warning: could not import checker module '{modname}': {e}",
                file=sys.stderr,
            )
            continue
    return list(REGISTRY.values())


def _is_old_api(cls: type) -> bool:
    """Return True if the checker still uses run(self, files) -> list[Report]."""
    try:
        sig = inspect.signature(cls.run)
    except (TypeError, ValueError):
        return False
    return "files" in sig.parameters


def _absorb_old_reports(aggregate: CheckReport, reports: list[Report]) -> None:
    for r in reports:
        file_str = str(r.file) if r.file else ""
        aggregate.add(
            r.checker,
            r.message,
            file=file_str,
            line=r.line or 0,
            severity=r.severity,
        )


def run_stage(
    stage: str,
    strict: bool = False,
    paths: list[Path] | None = None,
    json_output: bool = False,
) -> int:
    checker_classes = discover_checkers()
    aggregate = CheckReport(stage=stage)

    if not checker_classes:
        if json_output:
            print(json.dumps(aggregate.to_dict()))
        else:
            print(f"[check.py] No checkers found for stage={stage} (proceeding clean)")
        return 0

    if paths is not None:
        changed = list(paths)
    else:
        try:
            changed = git.changed_files(stage=stage)
        except Exception as e:
            print(f"[check.py] Warning: changed_files failed ({e}); proceeding with empty set", file=sys.stderr)
            changed = []

    for cls in checker_classes:
        if stage not in (cls.stages or []):
            continue

        matched = [f for f in changed if cls.matches_path(f)] if cls.file_globs else list(changed)

        try:
            if _is_old_api(cls):
                instance = cls()
                old_reports = instance.run(matched)
                _absorb_old_reports(aggregate, old_reports or [])
            else:
                instance = cls(changed_files=matched, stage=stage)
                report = instance.run()
                if report is not None:
                    aggregate.merge(report)
        except Exception as e:
            aggregate.add(cls.name, f"Checker crashed: {e}", severity="error")

    if json_output:
        print(json.dumps(aggregate.to_dict()))
    elif aggregate.findings:
        aggregate.print(strict=strict)

    return _aggregate_exit_code(aggregate, strict=strict)


def _aggregate_exit_code(report: CheckReport, strict: bool) -> int:
    """Exit code aligned with scripts.lib.report.aggregate:
    error → 1, strict warning → 1, info never escalates.
    """
    for f in report.findings:
        if f.severity == "error":
            return 1
        if strict and f.severity == "warning":
            return 1
    return 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Hook orchestrator")
    parser.add_argument("--stage", required=True, choices=["pre-commit", "commit-msg", "pre-push"])
    parser.add_argument("--strict", action="store_true", help="Treat warnings as errors")
    parser.add_argument("--paths", nargs="*", default=None,
                        help="File paths to check (override changed-file detection)")
    parser.add_argument("--json", action="store_true", default=False,
                        help="Machine-readable JSON output")
    args = parser.parse_args()

    try:
        os.chdir(git.repo_root())
    except Exception:
        pass

    p = [Path(x) for x in args.paths] if args.paths else None

    code = run_stage(args.stage, strict=args.strict, paths=p, json_output=args.json)
    sys.exit(code)


if __name__ == "__main__":
    main()
