#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."

FAST=0
[[ "${1:-}" == "--rapido" ]] && FAST=1

steps=(
  "Tipos nos três projetos|npm run typecheck:all"
  "ESLint|npm run lint"
  "Regra de arquitetura e mensagens (sem travessão)|bash scripts/check-text.sh"
  "Migrações coerentes|npm run db:check --workspace=@qqs/backend"
  "Contratos|npm test --workspace=@qqs/contracts"
  "Backend|npm test --workspace=@qqs/backend"
  "Frontend|npm test --workspace=@qqs/frontend"
  "Hooks do harness de IA|node --test scripts/hooks.test.cjs"
)
[[ $FAST -eq 0 ]] && steps+=("Cobertura do backend|npm run test:coverage --workspace=@qqs/backend")

failed=()
for step in "${steps[@]}"; do
  name="${step%%|*}"; command="${step#*|}"
  start=$SECONDS
  if output=$(eval "$command" 2>&1); then
    printf '\033[32m✔\033[0m %-52s %3ds\n' "$name" $((SECONDS - start))
  else
    printf '\033[31m✖\033[0m %-52s %3ds\n' "$name" $((SECONDS - start))
    echo "$output" | tail -25
    failed+=("$name")
  fi
done

echo
if [[ ${#failed[@]} -eq 0 ]]; then
  printf '\033[32mTudo certo.\033[0m\n'
else
  printf '\033[31mFalhou:\033[0m %s\n' "${failed[*]}"
  exit 1
fi
