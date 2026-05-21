#!/usr/bin/env python3
"""
Hook orchestrator — dispatches to individual checkers based on --stage.

Usage:
    python scripts/check.py --stage pre-commit [--strict]
    python scripts/check.py --stage commit-msg [--strict]
    python scripts/check.py --stage pre-push [--strict]
"""

import argparse
import importlib
import pkgutil
import sys
from pathlib import Path

from scripts.lib.report import CheckReport
from scripts.lib import git


def discover_checkers():
    """Dynamically discover all checker modules under scripts/checks/."""
    checkers = []
    checks_dir = Path(__file__).parent / "checks"
    for importer, modname, ispkg in pkgutil.iter_modules([str(checks_dir)]):
        if modname.startswith("_") or modname == "_base":
            continue
        module = importlib.import_module(f"scripts.checks.{modname}")
        for attr in dir(module):
            cls = getattr(module, attr)
            if isinstance(cls, type) and hasattr(cls, "name") and hasattr(cls, "run"):
                if cls.__module__ == module.__name__:
                    checkers.append(cls)
    return checkers


def run_stage(stage: str, strict: bool = False) -> int:
    report = CheckReport(stage=stage)
    checkers = discover_checkers()

    if not checkers:
        print(f"[check.py] No checkers found for stage={stage} (proceeding clean)")
        return 0

    changed = git.changed_files(staged=(stage != "pre-push"))
    branch = git.branch_name()

    for cls in checkers:
        if stage not in cls.stages:
            continue
        checker_files = changed if not getattr(cls, "full_tree", False) else []
        checker = cls(changed_files=checker_files, stage=stage)

        try:
            result = checker.run()
            report.merge(result)
        except Exception as e:
            report.add(cls.name, f"Checker crashed: {e}", severity="error")

    report.print(strict=strict)
    return report.exit_code()


def main():
    parser = argparse.ArgumentParser(description="Hook orchestrator")
    parser.add_argument("--stage", required=True, choices=["pre-commit", "commit-msg", "pre-push"])
    parser.add_argument("--strict", action="store_true", help="Treat warnings as errors")
    args = parser.parse_args()

    code = run_stage(args.stage, strict=args.strict)
    sys.exit(code)


if __name__ == "__main__":
    main()
