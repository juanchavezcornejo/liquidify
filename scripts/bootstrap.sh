#!/bin/sh
# Idempotent bootstrap — install .githooks/ into .git/hooks/.
# Usage: pnpm run setup  (or: sh scripts/bootstrap.sh)

set -eu

HOOKS_SRC=".githooks"
HOOKS_DST=".git/hooks"

if [ ! -d "$HOOKS_DST" ]; then
    echo "[bootstrap] ERROR: $HOOKS_DST does not exist -- not a git repository?"
    exit 1
fi

for hook in pre-commit commit-msg pre-push; do
    src="$HOOKS_SRC/$hook"
    dst="$HOOKS_DST/$hook"
    if [ -f "$src" ]; then
        cp "$src" "$dst"
        chmod +x "$dst"
        echo "[bootstrap] Installed $hook"
    else
        echo "[bootstrap] WARN: hook script $src not found, skipping"
    fi
done

echo "[bootstrap] Git hooks installed. Run 'pnpm run check' to verify."
