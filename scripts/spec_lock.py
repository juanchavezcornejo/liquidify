#!/usr/bin/env python3
"""LQ-223 · spec lock signer.

Usage:
    python3 scripts/spec_lock.py <component>

Computes SHA-256 of packages/*/src/components/<component>/spec.md and
writes the hex digest to the sibling spec.lock, signing the spec.

Exit codes:
    0  signed
    1  component not found or ambiguous
    2  usage error
"""

import hashlib
import sys
from pathlib import Path

from scripts.lib.git import repo_root


def find_component_spec(component: str, root: Path) -> Path | None:
    candidates = list(root.glob(f"packages/*/src/components/{component}/spec.md"))
    if len(candidates) != 1:
        return None
    return candidates[0]


def sign(spec_path: Path) -> str:
    digest = hashlib.sha256(spec_path.read_bytes()).hexdigest()
    lock_path = spec_path.with_name("spec.lock")
    lock_path.write_text(digest)
    return digest


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: python3 scripts/spec_lock.py <component>", file=sys.stderr)
        return 2

    component = sys.argv[1]
    root = repo_root()
    spec = find_component_spec(component, root)
    if spec is None:
        matches = list(root.glob(f"packages/*/src/components/{component}/spec.md"))
        if not matches:
            print(f"spec_lock: no spec.md found for component '{component}'", file=sys.stderr)
        else:
            print(
                f"spec_lock: ambiguous — multiple matches for '{component}':\n  "
                + "\n  ".join(str(m.relative_to(root)) for m in matches),
                file=sys.stderr,
            )
        return 1

    digest = sign(spec)
    print(f"signed {spec.relative_to(root)} -> {digest[:8]}...")
    return 0


if __name__ == "__main__":
    sys.exit(main())
