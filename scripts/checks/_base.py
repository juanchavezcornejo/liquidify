from abc import ABC, abstractmethod
from fnmatch import fnmatch
from pathlib import Path
from typing import Literal

from scripts.lib.report import Report, Severity

REGISTRY: dict[str, type["Checker"]] = {}


class Checker(ABC):
    """Abstract base for all checkers.

    Subclass attrs (override in subclass):
        name: kebab-case unique identifier.
        file_globs: tuple of fnmatch patterns to filter files
            (e.g. ``('packages/*/src/**/*.ts',)``).
        stage: which hook stage this checker runs on.
        default_severity: default severity for produced reports.
    """

    name: str
    file_globs: tuple[str, ...] = ()
    stage: Literal["pre-commit", "commit-msg", "pre-push"]
    default_severity: Severity = "error"

    def __init_subclass__(cls, **kwargs: object) -> None:
        super().__init_subclass__(**kwargs)
        REGISTRY[cls.name] = cls

    def matches(self, path: Path) -> bool:
        """Return True if *path* matches any glob in :attr:`file_globs`.

        An empty :attr:`file_globs` matches every path.
        """
        if not self.file_globs:
            return True
        return any(fnmatch(str(path), g) for g in self.file_globs)

    @abstractmethod
    def run(self, files: list[Path]) -> list[Report]:
        """Run the checker against *files* (already filtered by :meth:`matches`).

        Returns a list of :class:`Report` findings.
        """
        ...
