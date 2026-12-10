#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."

mapfile -t files < <( (git diff --name-only HEAD; git ls-files --others --exclude-standard) | sort -u \
  | grep -vE '(package-lock\.json|\.pdf$|\.txt$|snapshot\.json$|node_modules|\.sql$)' )

bad=()
for file in "${files[@]}"; do
  [[ -f "$file" ]] || continue
  if grep -qP '\x{2014}' "$file" 2>/dev/null; then bad+=("$file"); fi
done

if [[ ${#bad[@]} -gt 0 ]]; then
  echo "Travessão (U+2014) encontrado em:"; printf '  %s\n' "${bad[@]}"
  echo "Reescreva com dois-pontos ou outra pontuação."
  exit 1
fi
