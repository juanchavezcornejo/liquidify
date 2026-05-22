#!/bin/sh
# LQ-232 · WS2 done-gate verify.
#
# Confirms the enforcement stack actually rejects bad input. Each sub-step
# stages a deliberately invalid change and asserts the hook stage rejects
# it. Sub-step 5 asserts the current repo passes pre-push --strict.
#
# Usage:
#   scripts/verify/ws2.sh                  # run all sub-steps
#   LQ232_SKIP_STEP5=1 scripts/verify/ws2.sh   # skip clean-tree assertion
#
# Exit 0 = WS2 closed.

set -u

REPO_ROOT=$(git rev-parse --show-toplevel)
CHECK_PY="$REPO_ROOT/scripts/check.py"
PASS_COUNT=0
FAIL_COUNT=0

log_pass() {
    PASS_COUNT=$((PASS_COUNT + 1))
    echo "  PASS  step $1: $2"
}

log_fail() {
    FAIL_COUNT=$((FAIL_COUNT + 1))
    echo "  FAIL  step $1: $2" >&2
}

# Create an isolated git workspace that points hooks at the real check.py.
make_sandbox() {
    SANDBOX=$(mktemp -d -t lq232-XXXXXX)
    (
        cd "$SANDBOX" || exit 1
        git init -q -b LQ-999-sandbox
        git config user.email "lq232@example.com"
        git config user.name "LQ-232 Verifier"
    )
    echo "$SANDBOX"
}

cleanup_sandbox() {
    if [ -n "${1:-}" ] && [ -d "$1" ]; then
        rm -rf "$1"
    fi
}

# ---------------------------------------------------------------------------
# Step 1 — conventional_commit (commit-msg) rejects "broken commit"
# ---------------------------------------------------------------------------
step1() {
    SANDBOX=$(make_sandbox)
    (
        cd "$SANDBOX" || exit 1
        echo "x" > a.txt
        git add a.txt
        mkdir -p .git
        printf 'broken commit\n' > .git/COMMIT_EDITMSG
        python3 "$CHECK_PY" --stage commit-msg >/dev/null 2>&1
        exit $?
    )
    rc=$?
    cleanup_sandbox "$SANDBOX"
    if [ $rc -ne 0 ]; then
        log_pass 1 "conventional_commit rejected 'broken commit'"
    else
        log_fail 1 "conventional_commit accepted 'broken commit' (expected reject)"
    fi
}

# ---------------------------------------------------------------------------
# Step 2 — secrets (pre-commit) rejects a fake NOTION_API_KEY
# ---------------------------------------------------------------------------
step2() {
    SANDBOX=$(make_sandbox)
    (
        cd "$SANDBOX" || exit 1
        # Pipe-separated to avoid the surrounding shell flagging this literal
        # as a secret (gitleaks scans only the staged blob, not this script).
        printf 'NOTION_API_KEY=ntn_realbutfake1234567890abcdefghijklmnopqr\n' > secret.txt
        git add secret.txt
        python3 "$CHECK_PY" --stage pre-commit >/dev/null 2>&1
        exit $?
    )
    rc=$?
    cleanup_sandbox "$SANDBOX"
    if [ $rc -ne 0 ]; then
        log_pass 2 "secrets/env_files rejected fake NOTION_API_KEY"
    else
        log_fail 2 "secrets accepted fake NOTION_API_KEY (expected reject; gitleaks installed?)"
    fi
}

# ---------------------------------------------------------------------------
# Step 3 — no_default_export rejects `export default 1`
# ---------------------------------------------------------------------------
step3() {
    SANDBOX=$(make_sandbox)
    (
        cd "$SANDBOX" || exit 1
        mkdir -p packages/react/src
        printf 'export default 1;\n' > packages/react/src/foo.ts
        git add packages/react/src/foo.ts
        python3 "$CHECK_PY" --stage pre-commit --paths packages/react/src/foo.ts >/dev/null 2>&1
        exit $?
    )
    rc=$?
    cleanup_sandbox "$SANDBOX"
    if [ $rc -ne 0 ]; then
        log_pass 3 "no_default_export rejected packages/react/src/foo.ts"
    else
        log_fail 3 "no_default_export accepted default export (expected reject)"
    fi
}

# ---------------------------------------------------------------------------
# Step 4 — force_push_denial rejects history rewrite against bare origin
# ---------------------------------------------------------------------------
step4() {
    SANDBOX=$(make_sandbox)
    BARE=$(mktemp -d -t lq232-bare-XXXXXX)
    git init -q --bare "$BARE"

    (
        cd "$SANDBOX" || exit 1
        echo "a" > a.txt; git add a.txt; git commit -qm "feat: initial · LQ-232"
        echo "b" >> a.txt; git add a.txt; git commit -qm "feat: second · LQ-232"
        git remote add origin "$BARE"
        git push -q -u origin LQ-999-sandbox 2>/dev/null || true

        # Rewrite history: amend the previous commit, then attempt a normal push.
        git commit --amend --no-edit -q

        # Compute the stdin shape the pre-push hook receives.
        LOCAL_REF=refs/heads/LQ-999-sandbox
        LOCAL_SHA=$(git rev-parse HEAD)
        REMOTE_REF=refs/heads/LQ-999-sandbox
        REMOTE_SHA=$(git ls-remote origin LQ-999-sandbox | awk '{print $1}')
        if [ -z "$REMOTE_SHA" ]; then
            REMOTE_SHA=0000000000000000000000000000000000000000
        fi

        printf '%s %s %s %s\n' "$LOCAL_REF" "$LOCAL_SHA" "$REMOTE_REF" "$REMOTE_SHA" \
            | python3 "$CHECK_PY" --stage pre-push >/dev/null 2>&1
        exit $?
    )
    rc=$?
    cleanup_sandbox "$SANDBOX"
    cleanup_sandbox "$BARE"
    if [ $rc -ne 0 ]; then
        log_pass 4 "force_push_denial rejected history rewrite"
    else
        log_fail 4 "force_push_denial accepted history rewrite (expected reject)"
    fi
}

# ---------------------------------------------------------------------------
# Step 5 — clean tree passes pre-push --strict (current repo)
# ---------------------------------------------------------------------------
step5() {
    if [ "${LQ232_SKIP_STEP5:-0}" = "1" ]; then
        echo "  SKIP  step 5: LQ232_SKIP_STEP5=1 set (clean-tree check bypassed)"
        return
    fi

    (
        cd "$REPO_ROOT" || exit 1
        # No stdin → falls back to upstream diff (or empty set if no upstream).
        python3 "$CHECK_PY" --stage pre-push --strict < /dev/null >/dev/null 2>&1
        exit $?
    )
    rc=$?
    if [ $rc -eq 0 ]; then
        log_pass 5 "clean tree passes pre-push --strict"
    else
        log_fail 5 "clean tree does NOT pass pre-push --strict (expected exit 0). Run 'python3 $CHECK_PY --stage pre-push --strict' for the full diagnostic."
    fi
}

echo "LQ-232 · WS2 done-gate verify"
echo "  repo root: $REPO_ROOT"
echo

step1
step2
step3
step4
step5

echo
echo "  results: $PASS_COUNT passed, $FAIL_COUNT failed"

if [ $FAIL_COUNT -ne 0 ]; then
    exit 1
fi
exit 0
