#!/usr/bin/env bash
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}"

payload=$(cat)
[[ "$(printf '%s' "$payload" | node .claude/hooks/read-input.cjs stop_hook_active)" == "true" ]] && exit 0

git diff --quiet HEAD -- backend frontend packages || {
  if ! output=$(npm run typecheck:all 2>&1); then
    printf 'Os tipos não fecham. Corrija antes de encerrar:\n%s\n' "$(printf '%s' "$output" | grep 'error TS' | head -15)" >&2
    exit 2
  fi
}
exit 0
