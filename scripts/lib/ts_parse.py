"""Tree-sitter TypeScript bindings — cheap AST walks.

Currently a stub. Full implementation requires `pip install tree-sitter`
and a compiled TS grammar. Until then, use rg-based fallbacks.
"""

import subprocess
import json
from pathlib import Path


def extract_imports(filepath: Path) -> list[str]:
    """Extract import paths from a TypeScript file via regex fallback."""
    text = filepath.read_text() if filepath.exists() else ""
    imports = []
    for line in text.splitlines():
        line = line.strip()
        if line.startswith("import "):
            parts = line.split()
            for i, p in enumerate(parts):
                if p in ("from",) and i + 1 < len(parts):
                    imports.append(parts[i + 1].strip("\"'"))
        elif "require(" in line:
            match = __import__("re").search(r'require\(["\']([^"\']+)["\']', line)
            if match:
                imports.append(match.group(1))
    return imports


def has_default_export(filepath: Path) -> bool:
    """Check if file uses default exports via pattern match."""
    text = filepath.read_text() if filepath.exists() else ""
    patterns = [
        r"export\s+default\s+",
        r"export\s+\{\s*\w+\s+as\s+default\s*\}",
    ]
    for pattern in patterns:
        if __import__("re").search(pattern, text):
            return True
    return False
