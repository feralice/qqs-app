---
description: Guia a criação de uma rota HTTP seguindo a Clean Architecture do projeto
argument-hint: <método> <caminho> <o que a rota faz>
---

Crie a rota pedida em `$ARGUMENTS` na ordem abaixo. Cada passo termina com o teste verde antes do próximo.

1. **Regra de negócio**: escreva o teste do caso de uso em `backend/src/application/<área>/commands|queries`, veja falhar e implemente. Invariantes ficam em `backend/src/domain`. Nada de Express, Zod ou Drizzle nessas camadas.
2. **Autorização**: use `getVisibleVisit` (ou equivalente) antes de qualquer idempotência, para que repetir um `operationId` nunca devolva dado que o ator não enxerga.
3. **Persistência**: se mudar `backend/src/infrastructure/db/schema.ts`, rode `npm run db:generate --workspace=@qqs/backend`, revise o SQL, renomeie a migração com um nome claro e rode `npm run db:check --workspace=@qqs/backend`.
4. **Apresentação**: schemas Zod em `presentation/routes/<área>` com limites de tamanho (`.max()`), `access` obrigatório (`public`, `authenticated` ou `supervisor`) e presenter para não vazar campos internos. Conferir contra `@qqs/contracts` com `satisfies z.ZodType<T>`.
5. **Teste HTTP**: cobre o caminho feliz, 400 de validação, 401/403 de acesso e 404 de visita alheia.
6. **Jornada**: se a rota faz parte de um fluxo do dia a dia, estenda `backend/src/e2e/visit-journey.test.ts`.
7. Rode `npm run verify:fast`.
