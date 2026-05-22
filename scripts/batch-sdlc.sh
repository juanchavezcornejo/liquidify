#!/bin/bash
# batch-sdlc.sh — Process Liquidify tickets end-to-end via opencode run
#
# Usage:  ./scripts/batch-sdlc.sh LQ-100 LQ-101 LQ-102
#         ./scripts/batch-sdlc.sh --help
#
# Each step is a separate opencode run (fresh session = natural /clear).
# /review and /fix share one session so /fix can read the review output.
# /ship and /merge share one session so /merge can find the PR /ship created.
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
  --model, -m  Model to use (default: from project config)
  --help, -h   Show this message

Example:
  $SCRIPT_NAME LQ-100 LQ-101
  $SCRIPT_NAME --dry-run LQ-200
  $SCRIPT_NAME --model opencode/deepseek-v4-pro LQ-300
EOF
  exit 0
}

# ── args ──────────────────────────────────────────────
DRY_RUN=false
MODEL_FLAG=""
TICKETS=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=true; shift ;;
    --model|-m) MODEL_FLAG="--model $2"; shift 2 ;;
    --help|-h) usage ;;
    -*) echo "Unknown flag: $1"; usage ;;
    *) TICKETS+=("$1"); shift ;;
  esac
done

if [[ ${#TICKETS[@]} -eq 0 ]]; then
  echo "Error: at least one ticket ID required (e.g. LQ-100)"
  usage
fi

# ── helpers ───────────────────────────────────────────
opencode_cmd() {
  local msg="$1"
  echo "opencode run --dir \"$PROJECT_DIR\" --dangerously-skip-permissions $MODEL_FLAG \"$msg\""
}

status()  { echo -e "${GREEN}[OK]${NC}  $*"; }
warn()    { echo -e "${YELLOW}[!!]${NC} $*"; }
fail()    { echo -e "${RED}[FAIL]${NC} $*"; }
section() { echo ""; echo -e "${YELLOW}── $* ──${NC}"; }

process_ticket() {
  local ticket="$1"
  section "$ticket"

  # ── Step 1: Preflight + Kickoff (includes implementation) ──
  section "1. /preflight + /kickoff $ticket"
  local cmd
  cmd="Run /preflight first to verify main is synced and clean, then run /kickoff $ticket. Implement the ticket strictly according to its Notion Notes. Do all the work — this is the full implementation step."
  if $DRY_RUN; then
    echo "DRY-RUN: $(opencode_cmd "$cmd")"
  else
    opencode run --dir "$PROJECT_DIR" --dangerously-skip-permissions $MODEL_FLAG "$cmd" || {
      fail "$ticket: /kickoff failed"
      return 1
    }
  fi
  status "/kickoff $ticket done"

  # ── Step 2: Review + Fix (same session so /fix reads review output) ──
  section "2. /review $ticket + /fix"
  cmd="Run /review $ticket. After the review completes and produces its findings, run /fix to apply all mechanically-fixable issues. Fix every item — no prompts, no confirmation. Then report what was fixed and any remaining BLOCK items."
  if $DRY_RUN; then
    echo "DRY-RUN: $(opencode_cmd "$cmd")"
  else
    opencode run --dir "$PROJECT_DIR" --dangerously-skip-permissions $MODEL_FLAG "$cmd" || {
      fail "$ticket: /review or /fix failed"
      return 1
    }
  fi
  status "/review + /fix done"

  # ── Step 3: Ship + Merge (same session: ship creates PR, merge queues it) ──
  section "3. /ship + /merge"
  cmd="Run /ship to stage, commit, push, and create a PR. After the PR is created, run /merge to squash-merge it when CI passes. Confirm before merging."
  if $DRY_RUN; then
    echo "DRY-RUN: $(opencode_cmd "$cmd")"
  else
    opencode run --dir "$PROJECT_DIR" --dangerously-skip-permissions $MODEL_FLAG "$cmd" || {
      fail "$ticket: /ship or /merge failed"
      return 1
    }
  fi
  status "/ship + /merge done"

  # ── Step 4: Done ──
  section "4. /done $ticket"
  cmd="Run /done $ticket. Ask for merge confirmation, then move the Notion ticket to Done."
  if $DRY_RUN; then
    echo "DRY-RUN: $(opencode_cmd "$cmd")"
  else
    opencode run --dir "$PROJECT_DIR" --dangerously-skip-permissions $MODEL_FLAG "$cmd" || {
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
