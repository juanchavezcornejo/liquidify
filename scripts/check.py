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
import subprocess
import sys
from pathlib import Path

# Run as a file (`python3 scripts/check.py`) puts scripts/ — not the repo
# root — on sys.path[0], so the `scripts.*` package imports below fail with
# ModuleNotFoundError. Locally a stray PYTHONPATH entry masked this; CI has
# none. Put the repo root on the path explicitly so every invocation works.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from scripts.checks._base import REGISTRY
from scripts.lib.report import Report, aggregate, render
from scripts.lib import git

# LQ-324 follow-up — checkers that depend on the @liquidify/tokens build
# output (no_raw_css_units suggestion lookup, no_raw_css_units_in_build
# CSS scan) silently degrade when build/web/ is absent. On a fresh clone
# that drops --strict from green to red. Auto-build once, before
# dispatch, when the directory is missing and the caller has not asked
# to skip via --no-build (CI parallel jobs build separately).
TOKENS_BUILD_DIR = Path("packages/@liquidify/tokens/build/web")


def _ensure_tokens_build(no_build: bool) -> None:
    """Auto-build @liquidify/tokens when build/web/ is missing.

    F-6 (LQ-325): a silent skip leaves dependent checkers running against
    an empty token manifest — suggestions degrade to the generic fallback
    text and the gate's promised behaviour quietly disappears. Treat
    `pnpm` missing or build failure as hard errors so the orchestrator
    exits non-zero with a precise reason.
    """
    if no_build or TOKENS_BUILD_DIR.exists():
        return
    print(
        "[check.py] tokens build/web missing — running "
        "`pnpm --filter @liquidify/tokens build` "
        "(pass --no-build to skip)…",
        file=sys.stderr,
    )
    try:
        subprocess.run(
            ["pnpm", "--filter", "@liquidify/tokens", "build"],
            check=True,
            capture_output=True,
            text=True,
        )
    except FileNotFoundError as exc:
        print(
            "[check.py] pnpm not found on PATH; cannot auto-build "
            "@liquidify/tokens. Install pnpm or pass --no-build and "
            "run the build manually before invoking check.py.",
            file=sys.stderr,
        )
        raise SystemExit(2) from exc
    except subprocess.CalledProcessError as exc:
        print(
            f"[check.py] tokens auto-build failed (exit {exc.returncode}):\n"
            f"{exc.stderr or exc.stdout}",
            file=sys.stderr,
        )
        raise SystemExit(2) from exc


def discover_checkers():
    """Import all checker modules so they self-register via __init_subclass__."""
    checks_dir = Path(__file__).parent / "checks"
    for _, modname, _ in pkgutil.iter_modules([str(checks_dir)]):
        if modname.startswith("_"):
            continue
        try:
            __import__(f"scripts.checks.{modname}")
        except Exception as e:
            raise RuntimeError(f"Could not import checker module {modname}: {e}") from e
    required = {"ai_metadata", "package_boundaries", "coverage_floor", "publishable_artifact"}
    missing = required - set(REGISTRY)
    if missing:
        raise RuntimeError(f"Missing required checkers: {sorted(missing)}")
    return list(REGISTRY.values())


def run_stage(stage: str, strict: bool = False,
              paths: list[Path] | None = None,
              json_output: bool = False,
              no_build: bool = False,
              skip: set[str] | None = None) -> int:
    if stage == "pre-commit":
        _ensure_tokens_build(no_build)

    skip = skip or set()
    all_reports: list[Report] = []
    try:
        checker_classes = discover_checkers()
    except Exception as exc:
        checker_classes = []
        all_reports.append(Report(checker="gate_integrity", severity="error", message=str(exc)))
    unknown_skips = skip - {c.name for c in checker_classes}
    if unknown_skips:
        all_reports.append(Report(checker="gate_integrity", severity="error", message=f"Unknown skip names: {', '.join(sorted(unknown_skips))}"))
    if not any(c.stage == stage and c.name not in skip for c in checker_classes):
        all_reports.append(Report(checker="gate_integrity", severity="error", message=f"No active checkers for stage={stage}"))

    if paths is not None:
        changed = list(paths)
    else:
        try:
            changed = git.changed_files(stage=stage)
        except Exception as e:
            all_reports.append(Report(checker="gate_integrity", severity="error", message=f"Changed-file detection failed: {e}"))
            changed = []

    for checker_cls in checker_classes:
        if checker_cls.stage != stage:
            continue
        if checker_cls.name in skip:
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
            "passed": aggregate(all_reports, strict=strict) == 0,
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
    parser.add_argument("--no-build", action="store_true", default=False,
                        help=("Skip auto-build of @liquidify/tokens when "
                              "build/web/ is missing (intended for CI "
                              "parallel jobs that build separately)"))
    parser.add_argument("--skip", default="",
                        help=("Comma-separated checker names to skip. Intended "
                              "for CI to omit local-workflow guards that have "
                              "no meaning off a developer's machine, e.g. "
                              "branch_name, branch_protection, force_push_denial, "
                              "mutation_probe."))
    args = parser.parse_args()

    p = [Path(p) for p in args.paths] if args.paths else None
    skip = {s.strip() for s in args.skip.split(",") if s.strip()}
    # LQ_CHECK_SKIP: additive env form of --skip, for a wrapping process to
    # thin gate re-runs it cannot pass flags into (the pre-push hook's pytest
    # step spawns nested check.py runs via test scripts with fixed CLIs).
    skip |= {s.strip() for s in os.environ.get("LQ_CHECK_SKIP", "").split(",") if s.strip()}

    code = run_stage(args.stage, strict=args.strict, paths=p,
                     json_output=args.json, no_build=args.no_build, skip=skip)
    sys.exit(code)


if __name__ == "__main__":
    main()
