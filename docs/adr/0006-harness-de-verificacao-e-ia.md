# ADR 0006: harness de verificação e de trabalho com IA

Status: adotada. Data: 2026-12-09.

## Contexto

O projeto combina três pacotes TypeScript, regras de arquitetura e regras de equipe (Conventional Commits, texto sem travessão, sem stage amplo). Essas regras viviam só em documentos, e a verificação local divergia do CI. Ferramentas de IA também editam o repositório, então as mesmas regras precisam valer para elas sem depender de memória.

## Decisão

Um único caminho de verificação, usado no terminal e no CI: `npm run verify` (completo, com cobertura) e `npm run verify:fast`. Ele roda, nesta ordem: tipos dos três projetos, ESLint, regra de texto, consistência das migrações, testes de contratos, backend e frontend, e os testes dos hooks do harness.

Fronteiras de arquitetura viram teste, não convenção:

- Backend (`backend/src/architecture.test.ts`): `domain`, `application`, `infrastructure` e `presentation` só dependem para dentro. O leitor de imports cobre `import`, reexport, `import()` e `require()`.
- Frontend (`frontend/src/architecture.test.ts`): `app` usa `modules`, `modules` usa `shared`, nunca o contrário.
- Jornada (`backend/src/e2e/visit-journey.test.ts`): o fluxo agendar, remarcar, chegar, finalizar e consultar histórico e CSV roda pela API HTTP real com banco em memória.

O harness de IA fica em `.claude/` e é versionado:

- Hooks: `guard-bash.sh` bloqueia `git reset --hard`, `git clean`, push forçado, stage amplo, commit fora de Conventional Commits e coautoria de IA. `post-edit.sh` recusa travessão e roda ESLint no arquivo editado. `on-stop.sh` impede encerrar com tipos quebrados.
- Comandos: `/verificar`, `/nova-rota` e `/revisar`.
- Subagentes somente leitura: `revisor-seguranca` (OWASP, acesso e idempotência) e `revisor-arquitetura`.
- Os hooks têm testes automatizados (`scripts/hooks.test.cjs`) e entram no `verify`.

## Consequências

O custo de uma regra nova é escrever um teste ou um hook, e não lembrar de revisar. A revisão independente por subagente já achou falhas reais de acesso por idempotência, que viraram teste de regressão.

Limites: o ESLint usa regras recomendadas, sem análise de tipos (`type-checked`), por tempo de execução. A regra de texto olha só o que mudou em relação ao `HEAD`, para não reprovar documentos antigos. Os hooks valem para quem usa o Claude Code neste repositório; o CI é a garantia para todos.
