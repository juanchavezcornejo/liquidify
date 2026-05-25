#!/bin/bash
# batch-sdlc.sh — Process Liquidify tickets end-to-end via opencode
#
# Usage:  ./scripts/batch-sdlc.sh LQ-100 LQ-101 LQ-102
#         ./scripts/batch-sdlc.sh LQ-301..LQ-323
#         ./scripts/batch-sdlc.sh --help
#
# Each step is a separate `opencode run` (fresh session).
# Review + fix share one session so fix can read the review output.
# Ship + merge share one session so merge can find the PR ship created.
#
# Requires: opencode CLI in PATH, gh CLI in PATH

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT_NAME="$(basename "$0")"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

usage() {
  cat <<EOF
Usage: $SCRIPT_NAME [OPTIONS] LQ-XXX [LQ-YYY ...]

Process Liquidify tickets through the full SDLC pipeline:
  /preflight → /kickoff → /review → /fix → /ship → /merge → /done

Options:
  --dry-run    Print what would be executed without running
  --model, -m  Model to use (default: opencode-go/deepseek-v4-pro)
  --help, -h   Show this message

Example:
  $SCRIPT_NAME LQ-100 LQ-101
  $SCRIPT_NAME --dry-run LQ-200
  $SCRIPT_NAME --model opencode-go/kimi-k2.6 LQ-300
  $SCRIPT_NAME LQ-301..LQ-323
EOF
  exit 0
}

# ── args ──────────────────────────────────────────────
DRY_RUN=false
MODEL_FLAG="--model opencode-go/deepseek-v4-pro"
TICKETS=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=true; shift ;;
    --model|-m) MODEL_FLAG="--model $2"; shift 2 ;;
    --help|-h) usage ;;
    -*) echo "Unknown flag: $1"; usage ;;
    *LQ-*..LQ-*)
      # Range expansion: LQ-301..LQ-323
      lo="${1%%\.\.*}"; lo="${lo#LQ-}"
      hi="${1##*\.\.}"; hi="${hi#LQ-}"
      for ((n=lo; n<=hi; n++)); do TICKETS+=("LQ-$n"); done
      shift ;;
    *) TICKETS+=("$1"); shift ;;
  esac
done

if [[ ${#TICKETS[@]} -eq 0 ]]; then
  echo "Error: at least one ticket ID required (e.g. LQ-100)"
  usage
fi

# ── helpers ───────────────────────────────────────────
# Per-step wall-clock ceiling (seconds). Override: STEP_TIMEOUT=3600 ./batch...
STEP_TIMEOUT="${STEP_TIMEOUT:-1800}"

# macOS has no `timeout`; use perl as portable fallback.
timeout_run() {
  local secs="$1"; shift
  if command -v timeout >/dev/null 2>&1; then
    timeout "${secs}s" "$@"
  elif command -v gtimeout >/dev/null 2>&1; then
    gtimeout "${secs}s" "$@"
  else
    perl -e '
      use POSIX ":sys_wait_h";
      my $pid = fork();
      if ($pid == 0) { exec @ARGV; exit(127); }
      my $remaining = '"$secs"';
      my $status;
      while ($remaining > 0) {
        my $dead = waitpid($pid, WNOHANG);
        if ($dead == $pid) { $status = $?; last; }
        if ($dead == -1)   { last; }
        sleep 1;
        $remaining--;
      }
      if ($remaining <= 0) { kill 9, $pid; exit 124; }
      exit($status >> 8) if $status;
    ' -- "$@"
  fi
}

cc_cmd() {
  local msg="$1"
  echo "timeout_run ${STEP_TIMEOUT} opencode run --dangerously-skip-permissions $MODEL_FLAG --dir \"$PROJECT_DIR\" \"$msg\""
}

opencode_run() {
  local msg="$1"
  timeout_run "$STEP_TIMEOUT" \
    opencode run --dangerously-skip-permissions $MODEL_FLAG --dir "$PROJECT_DIR" "$msg"
}

status()  { echo -e "${GREEN}[OK]${NC}  $*"; }
warn()    { echo -e "${YELLOW}[!!]${NC} $*"; }
fail()    { echo -e "${RED}[FAIL]${NC} $*"; }
section() { echo ""; echo -e "${YELLOW}── $* ──${NC}"; }

# Prepended to every step. The batch is unattended with no TTY: the model
# must never enter plan mode or ask a question (both deadlock under --print).
AUTONOMY="You are running unattended in a non-interactive batch — there is NO terminal to answer prompts. Never enter plan mode and never ask clarifying questions; if a decision is needed, pick the safe default and proceed. Do all work directly."

process_ticket() {
  local ticket="$1"
  section "$ticket"

  # ── Step 1: Preflight + Kickoff (includes implementation) ──
  section "1. preflight + kickoff $ticket"
  local cmd
  cmd="$AUTONOMY First preflight: verify the main branch is synced with origin and the working tree is clean. Then kick off $ticket: read its Notion Notes and implement the ticket strictly according to them. Do all the work — this is the full implementation step."
  if $DRY_RUN; then
    echo "DRY-RUN: $(cc_cmd "$cmd")"
  else
    opencode_run "$cmd" || {
      fail "$ticket: /kickoff failed"
      return 1
    }
  fi
  status "/kickoff $ticket done"

  # ── Step 2: Review + Fix ──
  section "2. review $ticket + fix"
  cmd="$AUTONOMY Review the changes on the current branch for $ticket (correctness, project conventions, the checks under scripts/checks/). Then apply every mechanically-fixable issue you found — no prompts, no confirmation. Finally report what was fixed and any remaining blocking items."
  if $DRY_RUN; then
    echo "DRY-RUN: $(cc_cmd "$cmd")"
  else
    opencode_run "$cmd" || {
      fail "$ticket: /review or /fix failed"
      return 1
    }
  fi
  status "/review + /fix done"

  # ── Step 3: Ship + Merge ──
  section "3. ship + merge"
  cmd="$AUTONOMY Ship $ticket: stage all changes, commit with a conventional-commit message, push the branch, and open a PR with gh. After the PR exists, squash-merge it automatically once CI passes — no confirmation, this is an unattended batch."
  if $DRY_RUN; then
    echo "DRY-RUN: $(cc_cmd "$cmd")"
  else
    opencode_run "$cmd" || {
      fail "$ticket: /ship or /merge failed"
      return 1
    }
  fi
  status "/ship + /merge done"

  # ── Step 4: Done ──
  section "4. done $ticket"
  cmd="$AUTONOMY Finish $ticket: confirm the PR is merged (do not ask me — check with gh), then move the $ticket Notion ticket to Done."
  if $DRY_RUN; then
    echo "DRY-RUN: $(cc_cmd "$cmd")"
  else
    opencode_run "$cmd" || {
      fail "$ticket: /done failed"
      return 1
    }
  fi
  status "/done $ticket done"

  # ── Return to main for next ticket ──
  if ! $DRY_RUN; then
    cd "$PROJECT_DIR"
    git checkout main 2>/dev/null || true
    git pull origin main 2>/dev/null || true
  fi
}

# ── main ──────────────────────────────────────────────
echo ""
echo "Liquidify SDLC Batch — ${#TICKETS[@]} ticket(s)"
echo "Project: $PROJECT_DIR"
echo "Dry run: $DRY_RUN"
echo ""

PASS=()
FAIL=()

for ticket in "${TICKETS[@]}"; do
  if process_ticket "$ticket"; then
    PASS+=("$ticket")
  else
    FAIL+=("$ticket")
  fi
done

# ── summary ───────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════"
echo "SDLC Batch Complete"
echo "  Passed: ${#PASS[@]} — ${PASS[*]:-none}"
echo "  Failed: ${#FAIL[@]} — ${FAIL[*]:-none}"
echo "═══════════════════════════════════════════════════"

[[ ${#FAIL[@]} -eq 0 ]] && exit 0 || exit 1
