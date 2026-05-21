from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional

from scripts.lib.report import CheckReport


class Checker(ABC):
    """Base class for all checkers.

    Subclasses define:
    - name: unique checker identifier
    - stages: which hook stages this checker runs on
    - file_globs: glob patterns for files to check (empty = check all)

    Must implement run() which returns a CheckReport.
    """

    name: str = ""
    stages: list[str] = ["pre-commit"]
    file_globs: list[str] = []
    severity: str = "error"

    def __init__(self, changed_files: Optional[list[Path]] = None, stage: str = "pre-commit"):
        self._changed_files = changed_files or []
        self._stage = stage

    def filter_files(self, files: list[Path]) -> list[Path]:
        if not self.file_globs:
            return files
        import fnmatch
        matched = []
        for f in files:
            for pattern in self.file_globs:
                if fnmatch.fnmatch(str(f), pattern):
                    matched.append(f)
                    break
        return matched

    @abstractmethod
    def run(self) -> CheckReport:
        ...
