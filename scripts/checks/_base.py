"""Abstract Checker base — new API: run(self) -> CheckReport.

Subclasses set:
    name            kebab-case unique identifier (required)
    stages          list of hook stages this checker runs on
    file_globs      iterable of fnmatch patterns (empty = match all)
    severity        default severity (informational; checkers add findings
                    with explicit severity)

Subclasses receive at construction:
    changed_files   list[Path] already filtered by file_globs
    stage           the active stage string

Backward shim: a subclass that defines ``stage = "..."`` (singular, old API)
is auto-normalised to ``stages = [stage]``.
"""

import warnings
from abc import ABC, abstractmethod
from fnmatch import fnmatch
from pathlib import Path
from typing import Literal

from scripts.lib.report import CheckReport, Severity

Stage = Literal["pre-commit", "commit-msg", "pre-push"]

REGISTRY: dict[str, type["Checker"]] = {}


def clear_registry() -> None:
    REGISTRY.clear()


class Checker(ABC):
    name: str = ""
    stages: list[str] = []
    file_globs: tuple[str, ...] = ()
    severity: Severity = "error"

    def __init_subclass__(cls, **kwargs: object) -> None:
        super().__init_subclass__(**kwargs)
        if not cls.name:
            raise TypeError(
                f"Checker subclass {cls.__name__} must define a non-empty 'name'"
            )
        legacy = getattr(cls, "stage", None)
        if legacy and not cls.__dict__.get("stages"):
            cls.stages = [legacy]
        if not cls.stages:
            raise TypeError(
                f"Checker subclass {cls.__name__} must define non-empty 'stages'"
            )
        if cls.name in REGISTRY:
            warnings.warn(
                f"Checker name '{cls.name}' already registered — overwriting",
                stacklevel=2,
            )
        REGISTRY[cls.name] = cls

    def __init__(
        self,
        *,
        changed_files: list[Path] | None = None,
        stage: str | None = None,
    ) -> None:
        self._changed_files: list[Path] = list(changed_files or [])
        self._stage: str = stage or (self.stages[0] if self.stages else "")

    @classmethod
    def matches_path(cls, path: Path) -> bool:
        if not cls.file_globs:
            return True
        return any(fnmatch(path.as_posix(), g) for g in cls.file_globs)

    def matches(self, path: Path) -> bool:
        return self.matches_path(path)

    @staticmethod
    def commit_msg() -> str | None:
        path = Path(".git/COMMIT_EDITMSG")
        if path.exists():
            return path.read_text().strip()
        return None

    @abstractmethod
    def run(self) -> CheckReport:
        """Run the checker. Returns a CheckReport with stage + findings."""
        ...
