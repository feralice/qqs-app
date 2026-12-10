# Harness de verificação e de IA

Este guia mostra como validar uma mudança e como o repositório se protege de regressões. A decisão está na [ADR 0006](../adr/0006-harness-de-verificacao-e-ia.md).

## Verificar antes de commitar

```bash
npm run verify        # completo, com cobertura do backend
npm run verify:fast   # o mesmo, sem cobertura (é o que o CI roda)
npm run lint:fix      # corrige o que o ESLint sabe corrigir
```

Cada etapa aparece com tempo e resultado. Quando uma falha, as últimas linhas do erro são mostradas e o comando termina com código 1.

| Etapa | O que garante |
| --- | --- |
| Tipos | contracts, backend e frontend compilam em modo estrito |
| ESLint | imports de tipo, variáveis mortas, `console.log`, regras de hooks do React |
| Regra de texto | nenhum travessão (U+2014) nos arquivos alterados |
| Migrações | histórico do Drizzle consistente |
| Testes | contracts, backend (inclui arquitetura e jornada) e frontend (inclui fronteiras) |
| Hooks | os bloqueios do harness de IA continuam funcionando |

## Testes que protegem a arquitetura

- `backend/src/architecture.test.ts`: dependências entre camadas e pacotes externos.
- `frontend/src/architecture.test.ts`: `app -> modules -> shared`.
- `backend/src/e2e/visit-journey.test.ts`: jornada completa pela API HTTP.
- `frontend/src/shared/ui/tokens.test.ts`: estilos só usam tokens do tema, sem cores ou tamanhos soltos.

## Trabalhando com o Claude Code

Os arquivos em `.claude/` são versionados e valem para todos que abrirem o repositório.

| Recurso | Função |
| --- | --- |
| `/verificar` | roda `npm run verify` e corrige a causa de cada falha |
| `/nova-rota` | passo a passo para criar uma rota respeitando as camadas |
| `/revisar` | dois revisores independentes, de segurança e de arquitetura |
| Hook `guard-bash` | bloqueia reset forçado, limpeza, push forçado, stage amplo, commit fora do padrão e coautoria de IA |
| Hook `post-edit` | recusa travessão e roda ESLint no arquivo editado |
| Hook `on-stop` | não deixa encerrar com tipos quebrados |

Os hooks são testados em `scripts/hooks.test.cjs`. Para mudar uma regra, altere o script em `.claude/hooks/`, ajuste o teste e rode `npm run verify`.
