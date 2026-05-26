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
import pkgutil
import sys
from pathlib import Path

from scripts.checks._base import REGISTRY
from scripts.lib.report import Report, aggregate, render
from scripts.lib import git


def discover_checkers():
    """Import all checker modules so they self-register via __init_subclass__."""
    checks_dir = Path(__file__).parent / "checks"
    for _, modname, _ in pkgutil.iter_modules([str(checks_dir)]):
        if modname.startswith("_"):
            continue
        try:
            __import__(f"scripts.checks.{modname}")
        except Exception as e:
            print(f"[check.py] Warning: could not import checker module '{modname}': {e}", file=sys.stderr)
            continue
    return list(REGISTRY.values())


def run_stage(stage: str, strict: bool = False,
              paths: list[Path] | None = None,
              json_output: bool = False) -> int:
    checker_classes = discover_checkers()
    all_reports: list[Report] = []

    if not checker_classes:
        if json_output:
            print(json.dumps({"stage": stage, "passed": True, "findings": []}))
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

    for checker_cls in checker_classes:
        if checker_cls.stage != stage:
            continue

        checker = checker_cls()
        checker._changed_files = changed
        matched = [f for f in changed if checker.matches(f)]

        try:
            sig = inspect.signature(checker.run)
            if len(sig.parameters) > 0:
                result = checker.run(matched)
            else:
                result = checker.run()
            if isinstance(result, list):
                all_reports.extend(result)
            else:
                for f in result.findings:
                    all_reports.append(Report(
                        checker=f.checker,
                        severity=f.severity,
                        message=f.message,
                        file=Path(f.file) if f.file else None,
                        line=f.line,
                    ))
        except Exception as e:
            all_reports.append(Report(
                checker=checker_cls.name,
                severity="error",
                message=f"Checker crashed: {e}",
            ))

    if json_output:
        print(json.dumps({
            "stage": stage,
            "passed": aggregate(all_reports) == 0,
            "findings": [
                {
                    "checker": r.checker,
                    "message": r.message,
                    "file": str(r.file) if r.file else "",
                    "line": r.line or 0,
                    "severity": r.severity,
                    "fix": getattr(r, "fix", None),
                }
                for r in all_reports
            ],
        }))
    else:
        if all_reports:
            print(render(all_reports))

    return aggregate(all_reports, strict=strict)


def main():
    parser = argparse.ArgumentParser(description="Hook orchestrator")
    parser.add_argument("--stage", required=True, choices=["pre-commit", "commit-msg", "pre-push"])
    parser.add_argument("--strict", action="store_true", help="Treat warnings as errors")
    parser.add_argument("--paths", nargs="*", default=None,
                        help="File paths to check (override changed-file detection)")
    parser.add_argument("--json", action="store_true", default=False,
                        help="Machine-readable JSON output")
    args = parser.parse_args()

    p = [Path(p) for p in args.paths] if args.paths else None

    code = run_stage(args.stage, strict=args.strict, paths=p, json_output=args.json)
    sys.exit(code)


if __name__ == "__main__":
    main()
