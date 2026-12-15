"""Select CI test/typecheck packages from the actual checked-out diff."""

import argparse
import json
import os
import re
import subprocess
import sys

from scripts.checks.coverage_floor import FLOORS

WORKSPACE = {*FLOORS, "playground"}


def selected_packages() -> set[str]:
    scope = os.environ.get("LQ_CI_PACKAGES", "all")
    if scope == "all":
        return WORKSPACE.copy()
    names = set(scope.split(","))
    if not names <= WORKSPACE or names.isdisjoint(FLOORS):
        raise ValueError(f"Invalid CI package scope: {scope!r}")
    return names


def select(base: str, head: str, tier: str) -> str:
    if tier == "major" or not all(re.fullmatch("[0-9a-f]{40}", sha) for sha in (base, head)):
        return "all"
    try:
        files = subprocess.check_output(
            ["git", "diff", "--name-only", "--no-renames", "-z", base, head], text=True,
        ).split("\0")
        direct = set()
        dependents = tier == "minor"
        for path in files:
            if not path or path.startswith(".changeset/"):
                continue
            if re.search(r"/(?:package\.json$|tsconfig[^/]*\.json$|tsup\.|build\.)", path):
                return "all"
            if re.search(r"/(?:entries/|exports?/|index\.[cm]?tsx?$)", path):
                dependents = True
            match = re.fullmatch(r"packages/@liquidify/([^/]+)/(.+)", path)
            if path.startswith("apps/playground/"):
                direct.add("playground")
            elif match and match[1] in FLOORS:
                direct.add(match[1])
            else:
                # Unknown, shared or graph inputs (including the regression corpus).
                return "all"
        if not direct:
            return "all"

        # Prefix ... includes transitive dependents. Use the merge base and
        # actual checkout, including any changes from merge resolution.
        prefix = "..." if dependents else ""
        result = subprocess.check_output([
            "pnpm", "exec", "turbo", "ls", f"--filter={prefix}[{base}...{head}]", "--output=json",
        ], text=True)
        items = json.loads(result)["packages"]["items"]
        names = {item["name"].removeprefix("@liquidify/") for item in items}
        if not direct <= names <= WORKSPACE:
            return "all"
        if "playground" in names:
            # React owns the playground test harness in its Vitest config.
            names.add("react")
        return ",".join(sorted(names))
    except (OSError, subprocess.CalledProcessError, ValueError, KeyError, TypeError, AttributeError) as exc:
        print(f"Cannot determine CI packages, running all: {exc}", file=sys.stderr)
        return "all"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True)
    parser.add_argument("--head", required=True)
    parser.add_argument("--tier", choices=["none", "patch", "minor", "major"], required=True)
    args = parser.parse_args()
    print(select(args.base, args.head, args.tier))
