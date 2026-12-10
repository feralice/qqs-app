#!/usr/bin/env bash
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}"

payload=$(cat)
file=$(printf '%s' "$payload" | node .claude/hooks/read-input.cjs tool_input.file_path)
[[ -n "$file" && -f "$file" ]] || exit 0

case "$file" in
  *node_modules*|*package-lock.json|*.pdf|*.sql|*snapshot.json) exit 0 ;;
esac

if grep -qP '\x{2014}' "$file" 2>/dev/null; then
  echo "O travessão (U+2014) é proibido neste projeto. Reescreva com dois-pontos ou outra pontuação em: $file" >&2
  exit 2
fi

case "$file" in
  *.ts|*.tsx)
    if ! output=$(npx --no-install eslint --max-warnings=0 "$file" 2>&1); then
      printf 'ESLint reprovou %s:\n%s\n' "$file" "$output" >&2
      exit 2
    fi
    ;;
esac
exit 0
