---
description: Roda a verificação completa do monorepo e resume o resultado
allowed-tools: Bash(npm run verify:*), Bash(npm run verify), Bash(git status:*), Bash(git diff:*)
---

Execute `npm run verify` na raiz e acompanhe a saída.

- Se tudo passar, responda em uma frase com o tempo das etapas mais lentas.
- Se uma etapa falhar, mostre só o erro relevante (arquivo, linha, causa), corrija a causa raiz e rode `npm run verify:fast` até passar. Não afrouxe regra de lint, não apague teste e não use `--no-verify`.
- Ao final, liste o que ainda não foi verificado (por exemplo, o visual no Expo), sem declarar revisão visual que você não fez.
