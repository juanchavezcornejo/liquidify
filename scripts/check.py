#!/usr/bin/env python3
"""
Hook orchestrator — dispatches to individual checkers based on --stage.

Usage:
    python scripts/check.py --stage pre-commit [--strict] [--paths ...] [--json]
    python scripts/check.py --stage commit-msg --commit-msg-file <path> [--strict] [--json]
    python scripts/check.py --stage pre-push [--strict] [--paths ...] [--json]
"""

import argparse
import importlib
import json
import pkgutil
import sys
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport
from scripts.lib import git


def discover_checkers():
    """Dynamically discover all Checker subclasses under scripts/checks/."""
    checkers = []
    checks_dir = Path(__file__).parent / "checks"
    for _, modname, _ in pkgutil.iter_modules([str(checks_dir)]):
        if modname.startswith("_"):
            continue
        try:
            module = importlib.import_module(f"scripts.checks.{modname}")
        except Exception as e:
            print(f"[check.py] Warning: could not import checker module '{modname}': {e}", file=sys.stderr)
            continue
        for attr in dir(module):
            cls = getattr(module, attr)
            if isinstance(cls, type) and issubclass(cls, Checker) and cls is not Checker:
                if cls.__module__ == module.__name__:
                    checkers.append(cls)
    return checkers


def run_stage(stage: str, strict: bool = False,
              paths: list[Path] | None = None,
              json_output: bool = False,
              commit_msg_file: Path | None = None) -> int:
    report = CheckReport(stage=stage)
    checkers = discover_checkers()

    if not checkers:
        if json_output:
            print(json.dumps(report.to_dict()))
        else:
            print(f"[check.py] No checkers found for stage={stage} (proceeding clean)")
        return 0

    if paths is not None:
        changed = list(paths)
    else:
        changed = git.changed_files(stage=stage)

    branch = git.branch_name()

    for cls in checkers:
        if stage not in cls.stages:
            continue
        checker_files = changed if not getattr(cls, "full_tree", False) else []
        checker = cls(changed_files=checker_files, stage=stage,
                      commit_msg_file=commit_msg_file)

        try:
            result = checker.run()
            report.merge(result)
        except Exception as e:
            report.add(cls.name, f"Checker crashed: {e}", severity="error")

    if json_output:
        print(json.dumps(report.to_dict()))
    else:
        report.print(strict=strict)

    return report.exit_code(strict=strict)


def main():
    parser = argparse.ArgumentParser(description="Hook orchestrator")
    parser.add_argument("--stage", required=True, choices=["pre-commit", "commit-msg", "pre-push"])
    parser.add_argument("--strict", action="store_true", help="Treat warnings as errors")
    parser.add_argument("--paths", nargs="*", default=None,
                        help="File paths to check (override changed-file detection)")
    parser.add_argument("--json", action="store_true", default=False,
                        help="Machine-readable JSON output")
    parser.add_argument("--commit-msg-file", type=Path, default=None,
                        help="Path to commit message file (commit-msg stage)")
    args = parser.parse_args()

    p = [Path(p) for p in args.paths] if args.paths else None
    cmf = Path(args.commit_msg_file) if args.commit_msg_file else None

    code = run_stage(args.stage, strict=args.strict, paths=p, json_output=args.json,
                     commit_msg_file=cmf)
    sys.exit(code)


if __name__ == "__main__":
    main()
