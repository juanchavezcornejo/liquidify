#!/usr/bin/env python3
"""commit_preflight.py — validate a commit message BEFORE committing (B4).

Build agents repeatedly bounced off the commit-msg hooks: a >72-char subject
(conventional_commit), or a missing ``Mutation-Probe:`` trailer when a test
file was staged (mutation_probe). This helper runs those exact rules against a
proposed message WITHOUT committing, so an agent can self-check and fix the
message first instead of retrying into a rejected commit.

It REUSES the checker rules (it does not reimplement them), so it can never
drift from the gate.

Usage:
    python3 scripts/tools/commit_preflight.py --message "<msg>" [--has-test-file]
    git diff --cached --name-only | …                      # or:
    python3 scripts/tools/commit_preflight.py --message "<msg>" --staged
    echo "<msg>" | python3 scripts/tools/commit_preflight.py --staged

Exit 0 = would pass the commit-msg gate; exit 1 = would be rejected.
"""

import argparse
import subprocess
import sys
from pathlib import Path

# Run-as-file: put the repo root on sys.path so ``scripts.*`` imports resolve.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from scripts.checks.conventional_commit import (  # noqa: E402
    ALLOWED_TYPES,
    LQ_SUFFIX_RE,
    MAX_SUBJECT_LENGTH,
    NEEDS_LQ,
    SCOPE_CHARS_RE,
    SUBJECT_RE,
)
from scripts.checks.mutation_probe import (  # noqa: E402
    TRAILER_RE,
    _is_test_file,
)

CO_AUTHOR_RE = "Co-Authored-By:"


def _staged_has_test_file() -> bool:
    """True if any staged file is a test file (mutation_probe's trigger)."""
    try:
        out = subprocess.run(
            ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
            capture_output=True, text=True, check=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        return False
    return any(_is_test_file(Path(line)) for line in out.splitlines() if line)


def _check_conventional(subject: str) -> list[str]:
    errors: list[str] = []
    if len(subject) > MAX_SUBJECT_LENGTH:
        errors.append(
            f"subject is {len(subject)} chars, max {MAX_SUBJECT_LENGTH}"
        )
    match = SUBJECT_RE.match(subject)
    if not match:
        errors.append(
            "subject is not 'type[(scope)][!]: description'. Allowed types: "
            + ", ".join(sorted(ALLOWED_TYPES))
        )
        return errors  # nothing more to validate on an unparseable subject
    scope = match.group("scope")
    if scope and not SCOPE_CHARS_RE.match(scope):
        errors.append(f"scope '{scope}' must be kebab-case [a-z0-9-]")
    if match.group("type") in NEEDS_LQ and not LQ_SUFFIX_RE.match(subject):
        errors.append(
            f"type '{match.group('type')}' needs a ' · LQ-NNN' middot backlink"
        )
    return errors


def _has_trailer(message: str, marker_re) -> bool:
    return any(marker_re.match(line) for line in message.splitlines())


def preflight(
    message: str, has_test_file: bool = False
) -> tuple[bool, list[str], list[str]]:
    """Return (passed, errors, warnings).

    ``errors`` are conditions the commit-msg gate would REJECT; ``warnings`` are
    advisory (the gate ignores them, but the build preamble asks for them).
    """
    errors: list[str] = []
    warnings: list[str] = []

    if not message.strip():
        return False, ["commit message is empty"], []

    subject = message.split("\n")[0]
    errors.extend(_check_conventional(subject))

    if has_test_file and not _has_trailer(message, TRAILER_RE):
        errors.append(
            "a *.test.* / *.e2e.spec.ts file is staged but there is no "
            "'Mutation-Probe: <one-line patch that flips a new assertion red>' "
            "trailer (1..200 chars)"
        )

    if CO_AUTHOR_RE not in message:
        warnings.append(
            "no 'Co-Authored-By:' trailer (the build preamble asks for "
            "'Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>')"
        )

    return (len(errors) == 0), errors, warnings


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate a commit message before committing.")
    parser.add_argument("--message", "-m", help="the commit message (else read from stdin)")
    parser.add_argument(
        "--has-test-file", action="store_true",
        help="force the Mutation-Probe requirement (simulate a staged test file)",
    )
    parser.add_argument(
        "--staged", action="store_true",
        help="auto-detect whether a test file is staged via git",
    )
    args = parser.parse_args()

    message = args.message if args.message is not None else sys.stdin.read()
    has_test = args.has_test_file or (args.staged and _staged_has_test_file())

    passed, errors, warnings = preflight(message, has_test_file=has_test)

    for w in warnings:
        print(f"warning: {w}", file=sys.stderr)
    if passed:
        print("commit_preflight: OK — would pass the commit-msg gate")
        sys.exit(0)
    print("commit_preflight: REJECT — the commit-msg gate would fail:", file=sys.stderr)
    for e in errors:
        print(f"  - {e}", file=sys.stderr)
    sys.exit(1)


if __name__ == "__main__":
    main()
