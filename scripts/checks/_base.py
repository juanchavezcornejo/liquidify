import warnings
from abc import ABC, abstractmethod
from fnmatch import fnmatch
from pathlib import Path
from typing import Literal, Optional

from scripts.lib.report import Report, Severity

REGISTRY: dict[str, type["Checker"]] = {}


def clear_registry() -> None:
    REGISTRY.clear()


class Checker(ABC):
    """Abstract base for all checkers.

    Subclass attrs (override in subclass):
        name: kebab-case unique identifier.
        file_globs: tuple of fnmatch patterns to filter files
            (e.g. ``('packages/*/src/**/*.ts',)``).
        stage: which hook stage this checker runs on.
        default_severity: default severity for produced reports.
    """

    name: str = ""
    file_globs: tuple[str, ...] = ()
    stage: Literal["pre-commit", "commit-msg", "pre-push"] = "pre-commit"
    default_severity: Severity = "error"

    def __init__(
        self,
        *,
        changed_files: list[Path] | None = None,
        stage: str | None = None,
    ) -> None:
        self._changed_files: list[Path] = list(changed_files or [])
        self._stage: str = stage or self.stage

    def __init_subclass__(cls, **kwargs: object) -> None:
        super().__init_subclass__(**kwargs)
        if not cls.name:
            raise TypeError(
                f"Checker subclass {cls.__name__} must define a non-empty 'name'"
            )
        if cls.name in REGISTRY:
            warnings.warn(
                f"Checker name '{cls.name}' already registered — overwriting",
                stacklevel=2,
            )
        # Backward compat: normalise `stages` (list) → `stage` (str)
        if hasattr(cls, 'stages') and isinstance(cls.stages, list) and cls.stages:
            cls.stage = cls.stages[0]
        REGISTRY[cls.name] = cls

    def matches(self, path: Path) -> bool:
        """Return True if *path* matches any glob in :attr:`file_globs`.

        An empty :attr:`file_globs` matches every path.
        """
        if not self.file_globs:
            return True
        return any(fnmatch(path.as_posix(), g) for g in self.file_globs)


    @staticmethod
    def commit_msg() -> str | None:
        """Read the commit message from .git/COMMIT_EDITMSG."""
        path = Path(".git/COMMIT_EDITMSG")
        if path.exists():
            return path.read_text().strip()
        return None

    @abstractmethod
    def run(self, files: list[Path]) -> list[Report]:
        """Run the checker against *files* (already filtered by :meth:`matches`).

        Returns a list of :class:`Report` findings.
        """
        ...
