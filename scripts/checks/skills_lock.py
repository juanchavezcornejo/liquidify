import hashlib
import json
from pathlib import Path

from scripts.checks._base import Checker
from scripts.lib.git import repo_root
from scripts.lib.report import CheckReport

LOCK_FILE = "skills-lock.json"
SKILLS_ROOT = Path(".claude/skills")


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


class SkillsLock(Checker):
    """Enforce skills-lock.json is authoritative for `.claude/skills/`.

    Every skill directory must have a lock entry; every lock entry must have a
    skill file; the SKILL.md content hash must match `computedHash`. Drift in
    either direction is non-deterministic agent context and fails the gate.
    """

    name = "skills_lock"
    stages = ["pre-commit"]
    severity = "error"

    def run(self) -> CheckReport:
        report = CheckReport(stage=self._stage)
        root = repo_root()

        lock_path = root / LOCK_FILE
        if not lock_path.exists():
            report.add(
                self.name,
                f"{LOCK_FILE} missing — required to lock the skill catalog",
                severity="error",
            )
            return report

        try:
            lock = json.loads(lock_path.read_text())
        except (json.JSONDecodeError, OSError):
            report.add(
                self.name,
                f"{LOCK_FILE} failed to parse",
                severity="error",
            )
            return report

        locked: dict[str, dict] = lock.get("skills", {}) or {}

        skills_dir = root / SKILLS_ROOT
        on_disk: set[str] = (
            {p.name for p in skills_dir.iterdir() if (p / "SKILL.md").exists()}
            if skills_dir.exists()
            else set()
        )

        for name in sorted(on_disk - locked.keys()):
            report.add(
                self.name,
                f"{name}: present in {SKILLS_ROOT}/ but missing from {LOCK_FILE}",
                severity="error",
            )

        for name in sorted(locked.keys() - on_disk):
            report.add(
                self.name,
                f"{name}: declared in {LOCK_FILE} but not installed under {SKILLS_ROOT}/",
                severity="error",
            )

        for name in sorted(locked.keys() & on_disk):
            entry = locked[name]
            expected = entry.get("computedHash")
            if not expected:
                report.add(
                    self.name,
                    f"{name}: lock entry missing computedHash",
                    severity="error",
                )
                continue
            skill_md = root / SKILLS_ROOT / name / "SKILL.md"
            actual = _sha256(skill_md)
            if entry.get("sourceType") == "local" and actual != expected:
                report.add(
                    self.name,
                    f"{name}: SKILL.md hash {actual[:12]} != lock {expected[:12]} "
                    f"(local skill edited without lock update)",
                    severity="error",
                )

        return report
