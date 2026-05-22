import hashlib
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.report import CheckReport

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
    stages = ["pre-commit"]
    severity = "error"
    file_globs = [COMPONENT_SPEC_GLOB]

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        spec_files = self.filter_files(self._changed_files)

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
                report.add(
                    self.name,
                    EXIT_MSG.format(
                        component=comp,
                        got_short=short(got),
                        want_short=short(want),
                    ),
                    file=str(spec_path),
                    severity="error",
                )

        return report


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
