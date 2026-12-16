# QQS App

[![CI](https://github.com/feralice/qqs-app/actions/workflows/ci.yml/badge.svg)](https://github.com/feralice/qqs-app/actions/workflows/ci.yml)

Aplicativo de visitas técnicas para a QQS, com cadastro de empresas e sistemas, agenda, check-in por localização e histórico administrativo. O técnico consulta dados salvos no aparelho e registra operações para sincronizar quando a conexão volta.

O projeto usa um monólito modular com Clean Architecture no backend. Casos de uso dependem de interfaces; Express, banco, CSV e segurança ficam nos adaptadores. Um teste verifica a direção dos imports.

## O que está implementado

- Login por e-mail e senha, cadastro de técnicos e refresh token com rotação.
- Empresas com CNPJ validado, coordenadas, raio de atendimento e sistemas.
- Uma visita pode ter vários técnicos; o primeiro é o responsável. O técnico ou o supervisor reagenda visitas não iniciadas, com motivo, e o histórico fica registrado.
- O técnico agenda, inicia e conclui visitas; fora do raio, o check-in exige justificativa. Fotos vêm da câmera ou da galeria e ficam no aparelho.
- Supervisores consultam o painel e o histórico, exportam CSV e alteram agenda e responsável.
- Dados locais e fila de operações mantêm o trabalho disponível offline. A API usa o id da visita e `operationId` nas retentativas.

Checklists por tipo de sistema, assinatura, PDF e armazenamento de fotos em serviço de objetos ainda dependem dos requisitos pendentes. O serviço de notificações tem testes de caso de uso, mas não está conectado às rotas nem a provedores reais.

## Stack e organização

| Parte | Tecnologias |
| --- | --- |
| App mobile e web | React Native, Expo, Expo Router, TypeScript |
| API | Node.js, Express 5, Zod 4, Pino, Swagger UI |
| Banco | PostgreSQL, Drizzle ORM e PGlite no desenvolvimento |
| Dados no aparelho | Expo SQLite; localStorage na versão web |
| Qualidade | TypeScript strict, ESLint, node:test, testes de arquitetura e de jornada, GitHub Actions |

```mermaid
flowchart LR
  App[Expo / React Native] -->|REST / JSON| Presentation[Presentation: Express e schemas]
  App --> Local[Dados locais e fila]
  Presentation --> Application[Application: comandos, consultas e ports]
  Presentation --> Infrastructure[Infrastructure: Drizzle, JWT, CSV e logger]
  Infrastructure --> Application
  Application --> Domain[Domain: entidades e invariantes]
  Infrastructure --> Database[(PostgreSQL / PGlite)]
  Domain --> Contracts[Contracts compartilhados]
```

As setas entre camadas representam dependências de código. `backend/src/presentation/app.ts` compõe os adaptadores concretos.

```text
backend/src/
  domain/           entidades, invariantes e erros por categoria
  application/      commands, queries e ports por área de negócio
  infrastructure/   persistência, segurança, CSV, relógio e logging
  presentation/     HTTP, rotas, schemas e composição
  test-support/     helpers e repositórios em memória para testes
frontend/
  app/              navegação com Expo Router
  src/modules/      auth, clients, visits, admin, location e sync
packages/contracts/ tipos e validações compartilhados
docs/               requisitos, arquitetura, ADRs, specs e planos
```

## Rodar localmente

Use Node.js 22 e npm 10 ou superior. Na raiz:

```bash
npm ci
npm run dev:backend
```

Sem `DATABASE_URL`, o backend aplica as migrações e usa PGlite em `backend/.data/pglite`. As contas locais são `admin1@qqs.app` / `Admin123!` e `tecnico@qqs.app` / `Tecnico123!`. O seed não roda em produção.

Em outro terminal:

```bash
npm run dev:web
# Ou, para o dispositivo:
npm run dev:frontend
```

A API responde em `http://localhost:3333`. A documentação interativa está em [Swagger UI](http://localhost:3333/docs/) e o documento gerado em [OpenAPI](http://localhost:3333/openapi.json). Faça login, copie o `accessToken` e use **Authorize** no Swagger.

Para um aparelho na rede local, configure o endereço acessível da API:

```bash
EXPO_PUBLIC_API_URL=http://192.168.0.10:3333 npm run dev:frontend
```

Para testar o app Android em um celular físico pela rede local, inicie o backend com `HOST=0.0.0.0`: fora de produção o padrão agora é `127.0.0.1`.

Com PostgreSQL, defina `DATABASE_URL` e `JWT_SECRET`. Veja as instruções e variáveis em [ambiente local](docs/desenvolvimento/ambiente-local.md).

## Produção

O backend recusa subir com configuração insegura. Em produção, defina:

| Variável | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | URL do PostgreSQL gerenciado. Sem ela, o backend recusa o PGlite, a menos que `ALLOW_PGLITE_IN_PRODUCTION=true` |
| `JWT_SECRET` | segredo com 32 caracteres ou mais, gerado com `openssl rand -base64 48`. O valor de exemplo é recusado |
| `TRUST_PROXY` | `true` atrás de load balancer ou proxy reverso, para o limite de login ler o IP real |
| `CORS_ORIGINS` | origens web permitidas, separadas por vírgula. O app Android não precisa |
| `EXPOSE_API_DOCS` | `true` só se o Swagger deve ficar público |

O app Android lê a API de `EXPO_PUBLIC_API_URL`, definida por perfil em `frontend/eas.json`, sempre com `https://`. Antes de publicar, confirme o `android.package` em `frontend/app.json`: ele não muda depois de publicado na Play Store.

Antes do primeiro deploy, confira também:

- `TRUST_PROXY=true` é obrigatório atrás de load balancer. Sem ele, todos os clientes caem no mesmo IP do balanceador, e 30 logins com falha bloqueiam o login de todo mundo por 15 minutos.
- A migração `0006_refresh_token_families` apaga os refresh tokens existentes: no deploy, cada sessão aberta sai uma única vez e a pessoa precisa entrar de novo.
- Check-in e check-out sincronizados com qualquer atraso são aceitos com o horário do aparelho (só horário futuro é ajustado para o do servidor). Quando o servidor recebe um deles mais de 24 horas depois desse horário, a visita aparece como "Sincronizada com atraso" no app do supervisor e no CSV do histórico. A migração `0009_visit_late_sync` cria as colunas com o horário de recebimento; visitas anteriores a ela nunca aparecem como atrasadas.
- Operações ainda não sincronizadas continuam guardadas no armazenamento local do aparelho depois do logout e só são enviadas quando o mesmo usuário entrar outra vez.
- Troque o endereço de exemplo `https://api.exemplo.com.br` em `frontend/eas.json` pela URL real da API antes de gerar builds de produção.
- O bloco `overrides` do `package.json` força o `minimatch` corrigido dentro do `@expo/fingerprint`, que trazia uma versão vulnerável; essa versão exige Node 20 ou 22 em diante, o que o CI usa e o `frontend/eas.json` fixa nos perfis de build (Node 22).

Os PDFs de checklist e as transcrições do cliente saíram do controle de versão, mas continuam no histórico antigo do git.

## Ambiente de teste na AWS

`infra/aws/qqs-teste.yaml` (CloudFormation) cria um servidor Lightsail em São Paulo com IP fixo, firewall (80 e 443 abertos; SSH só pelo console do Lightsail) e, se um e-mail for informado, um alerta de orçamento. No primeiro boot o servidor instala Docker, baixa este repositório e sobe `deploy/docker-compose.yml`: PostgreSQL 16, a API, Nginx e Certbot. As senhas do banco e o `JWT_SECRET` são gerados no próprio servidor, em `/opt/qqs-app/deploy/.env`, e a API fica em `https://api.<ip-com-hifens>.sslip.io` com certificado do Let's Encrypt.

```bash
aws cloudformation deploy --region sa-east-1 --stack-name qqs-teste \
  --template-file infra/aws/qqs-teste.yaml --parameter-overrides BudgetEmail=voce@exemplo.com
aws lightsail reboot-instance --region sa-east-1 --instance-name qqs-teste   # passa a usar o IP fixo
aws cloudformation describe-stacks --region sa-east-1 --stack-name qqs-teste --query "Stacks[0].Outputs"
```

O banco começa vazio. Para criar a primeira conta de supervisor, abra o SSH pelo console do Lightsail e rode:

```bash
cd /opt/qqs-app/deploy && read -rsp "Senha: " SENHA && echo
sudo docker compose exec -T -e SUPERVISOR_NAME="Seu nome" -e SUPERVISOR_EMAIL=voce@exemplo.com \
  -e SUPERVISOR_PASSWORD="$SENHA" api node --import tsx src/create-supervisor.ts
```

O Lightsail cobra enquanto o servidor existir, mesmo desligado. Ao terminar os testes, apague tudo com `aws cloudformation delete-stack --region sa-east-1 --stack-name qqs-teste`; os dados do servidor se perdem.

## Verificar o projeto

```bash
npm run verify        # tipos, ESLint, regras de texto, migrações, testes e cobertura
npm run verify:fast   # o mesmo, sem cobertura
```

Cada etapa aparece com seu tempo. Os comandos individuais continuam disponíveis: `npm run typecheck:all`, `npm run lint`, `npm test` e `npm run db:check --workspace=@qqs/backend`. Os testes de persistência usam PGlite em memória; não exigem um PostgreSQL externo. Veja o [guia do harness](docs/desenvolvimento/harness.md).

O CI roda `verify:fast` em pushes e pull requests. O relatório textual de cobertura do backend fica no artefato `backend-coverage`. `drizzle-kit check` confere a consistência do histórico de migrações; mudanças no schema também exigem gerar e revisar a migração SQL.

## Decisões e contribuição

As decisões de arquitetura estão em [docs/adr](docs/adr/README.md), incluindo limites da idempotência e a fonte única de schemas HTTP/OpenAPI. O [documento de arquitetura](docs/arquitetura/ARQ-001-qqs-app.md) descreve os componentes e o que ainda está planejado.

Para ferramentas de IA, [CLAUDE.md](CLAUDE.md) reúne as regras do projeto, também referenciadas por [AGENTS.md](AGENTS.md). Hooks, comandos e subagentes de revisão ficam em `.claude/` e estão descritos no [guia do harness](docs/desenvolvimento/harness.md).
