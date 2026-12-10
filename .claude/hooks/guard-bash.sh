#!/usr/bin/env bash
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}"

command=$(cat | node .claude/hooks/read-input.cjs tool_input.command)

block() {
  echo "Bloqueado pelo harness do projeto: $1" >&2
  exit 2
}

[[ "$command" =~ git[[:space:]]+reset[[:space:]]+--hard ]] && block "git reset --hard descartaria trabalho não commitado (CLAUDE.md: preserve alterações anteriores)."
[[ "$command" =~ git[[:space:]]+clean[[:space:]]+-[a-zA-Z]*f ]] && block "git clean apagaria arquivos não rastreados."
[[ "$command" =~ git[[:space:]]+push[[:space:]].*(--force|-f)([[:space:]]|$) ]] && block "push forçado reescreve o histórico remoto."
[[ "$command" =~ git[[:space:]]+(add[[:space:]]+(-A|--all|\.)([[:space:]]|$)) ]] && block "stage amplo: adicione arquivos por caminho explícito."

if [[ "$command" =~ git[[:space:]]+commit ]]; then
  shopt -s nocasematch
  [[ "$command" =~ co-authored-by ]] && block "nunca adicione IA como coautora de commit (CLAUDE.md)."
  shopt -u nocasematch
  printf '%s' "$command" | grep -qP '\x{2014}' && block "o travessão (U+2014) é proibido na mensagem de commit."
  [[ "$command" =~ -m[[:space:]]+[\"\']?(feat|fix|chore|docs|refactor|test|perf|build|ci|style|revert)(\([a-z0-9-]+\))?!?: ]] || \
    [[ "$command" =~ (-F|--file|--amend|--no-edit|<<) ]] || \
    block "use Conventional Commits, por exemplo fix(admin): omitir filtros vazios no histórico."
fi
exit 0
