import hashlib
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import Report

REPO_ROOT = Path(__file__).resolve().parents[2]

SHORT_HASH_LEN = 7

COMPONENT_SPEC_GLOB = "**/spec.md"

EXIT_MSG = (
    "{component}/spec.md: hash mismatch"
    " (have {got_short}, locked {want_short})."
    " Re-run `pnpm run spec:lock {component}` to re-sign."
)


def compute_hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def component_name(spec_path: Path) -> str:
    return spec_path.resolve().parent.name


def short(h: str) -> str:
    return h[:SHORT_HASH_LEN]


class SpecLock(Checker):
    name = "spec_lock"
    stage = "pre-commit"
    default_severity = "error"
    file_globs = [COMPONENT_SPEC_GLOB]

    def run(self, files: list[Path]) -> list[Report]:
        reports: list[Report] = []
        spec_files = [f for f in files if f.name == "spec.md"]

        for spec_path in spec_files:
            if not spec_path.exists():
                continue

            lock_path = spec_path.with_name("spec.lock")
            if not lock_path.exists():
                continue

            got = compute_hash(spec_path)
            want = lock_path.read_text().strip()

            if got != want:
                comp = component_name(spec_path)
                reports.append(Report(
                    checker=self.name,
                    severity="error",
                    message=EXIT_MSG.format(
                        component=comp,
                        got_short=short(got),
                        want_short=short(want),
                    ),
                    file=spec_path,
                ))

        return reports


def lock_spec(component: str) -> int:
    spec_path = REPO_ROOT / "packages" / "@liquidify" / "react" / "src" / "components" / component / "spec.md"
    if not spec_path.exists():
        print(f"spec_lock: spec.md not found for component '{component}' at {spec_path}", flush=True)
        return 1
    digest = compute_hash(spec_path)
    lock_path = spec_path.with_name("spec.lock")
    lock_path.write_text(digest)
    print(f"spec_lock: {component}/spec.md locked ({short(digest)})", flush=True)
    return 0


if __name__ == "__main__":
    import argparse
    import sys

    parser = argparse.ArgumentParser(description="Spec lock sign-off tool")
    parser.add_argument("--lock", type=str, metavar="COMPONENT", help="Sign (lock) the spec for the given component")
    args = parser.parse_args()

    if args.lock:
        sys.exit(lock_spec(args.lock))
    else:
        parser.print_usage()
        sys.exit(1)
