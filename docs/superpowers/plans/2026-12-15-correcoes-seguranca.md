# Correções de segurança: plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** fechar todos os achados da auditoria de 2026-12-15 (C1, A1, A2, M1 a M8, B1 a B12 e dependências) sem quebrar o fluxo offline.

**Arquitetura:** as regras de negócio (janela de horário, equipe, visibilidade, idempotência por ator) ficam nos casos de uso e no domínio. Formato e limites de entrada ficam nos schemas Zod de `presentation`. Configuração insegura é recusada em `config.ts` antes do servidor subir. Na web, usada só em desenvolvimento, os tokens ficam em memória.

**Stack:** Express 5, Zod 4, Drizzle (PostgreSQL/PGlite), jsonwebtoken, bcryptjs, Expo Router, `node --test`.

**Spec:** o relatório da auditoria está na conversa de 2026-12-15. Decisões da dona do projeto:
- o produto é um app Android; a web fica só para desenvolvimento, com tokens em memória;
- PDFs do cliente e `transcricoes/` saem do git e continuam no disco.

## Restrições globais

- Não commitar: a dona do projeto pede o commit depois de revisar. Em vez de commitar, marque o checkbox da tarefa aqui.
- TDD: escreva o teste de regressão, veja ele falhar e só então implemente.
- `domain` e `application` não importam Express, Zod nem Drizzle (`backend/src/architecture.test.ts`).
- O caractere U+2014 é proibido em textos, documentos e comentários. O código não leva comentários em português.
- Mudou `schema.ts`: rode `npm run db:generate --workspace=@qqs/backend`, revise o SQL gerado e não edite migrações antigas.
- Ao final de cada tarefa, rode os testes e o typecheck dos workspaces afetados.

## Foco da revisão

1. Fila offline: um check-in feito há 3 dias sem rede ainda precisa sincronizar. A janela de horário (Task 8) aceita até 7 dias no passado, e o teste usa exatamente 7 dias menos 1 minuto.
2. Retentativa da fila depois de um 409 por versão (Task 7): a retentativa com o mesmo `operationId` precisa devolver a visita já aplicada, e não gerar outro 409.
3. Recarregar a página web (Task 6): pede login de novo, e nenhum token aparece no `localStorage`.
4. Android: login e refresh continuam pelo corpo JSON e com SecureStore. A API em release precisa ser HTTPS (Task 14).
5. Rotas web e API com o mesmo caminho (`/admin/...`): com o build web servido, um F5 em `/admin/history` precisa devolver o `index.html` e não o JSON da API.

---

### Task 0: dependências vulneráveis

**Arquivos:** `package-lock.json`, `backend/package.json` e `docker-compose.yml`.

- [ ] Rodar `npm audit fix` sem `--force` e depois `npm install drizzle-orm@^0.45.2 --workspace=@qqs/backend`.
- [ ] Rodar `npm audit --omit=dev`. Registrar aqui o que sobrar e por qual pacote entra (Expo exige major, então fica pendente).
- [ ] No `docker-compose.yml`, trocar `"5432:5432"` por `"127.0.0.1:5432:5432"` (B11).
- [ ] Rodar `npm run verify:fast` e esperar tudo verde.

### Task 1: configuração segura e endurecimento HTTP (C1, A2, B1, B2, B6, B7)

**Arquivos:**
- Modificar: `backend/src/config.ts`, `backend/src/config.test.ts`, `backend/src/server.ts`, `backend/src/presentation/app.ts`, `backend/src/presentation/http/error-handler.ts`, `backend/src/infrastructure/security/jwt-token-service.ts`, `backend/.env.example`, `README.md` (seção de variáveis).
- Testes: `backend/src/config.test.ts`, `backend/src/presentation/app.test.ts` (novo), `backend/src/infrastructure/security/jwt-token-service.test.ts` (novo).
- Dependência nova: `helmet`.

**Interfaces:**
- Produz `ServerConfig` com estes campos:
  - `jwtSecret: string` (agora obrigatório);
  - `corsOrigins: string[]`;
  - `exposeApiDocs: boolean`;
  - `trustProxy: boolean`;
  - `production: boolean`;
- Produz `AppDependencies` com estes campos:
  - `jwtSecret: string` (obrigatório e sem fallback);
  - `corsOrigins?: string[]` (padrão `[]`);
  - `exposeApiDocs?: boolean` (padrão `true`);
  - `trustProxy?: boolean`;
  - `production?: boolean`.
- Produz a constante `JWT_ISSUER = "qqs-api"` e `JWT_AUDIENCE = "qqs-app"` em `jwt-token-service.ts`.

- [ ] **Escrever os testes que falham em `config.test.ts`:**
  - `production without JWT_SECRET refuses to start`: `loadServerConfig({NODE_ENV:"production", DATABASE_URL:"postgres://x"})` lança `/JWT_SECRET/`;
  - `short or example JWT_SECRET is refused`: lança com `"curto"` e com `"troque_este_segredo_antes_de_ir_pra_producao"` e aceita 32 caracteres aleatórios;
  - `production without DATABASE_URL refuses PGlite`: lança `/DATABASE_URL/`, a menos que `ALLOW_PGLITE_IN_PRODUCTION=true`;
  - `local development without JWT_SECRET gets a random secret`: dois `loadServerConfig({})` têm `jwtSecret` com 64+ caracteres e diferentes entre si;
  - `default host is 127.0.0.1 outside production and 0.0.0.0 in production`;
  - `CORS_ORIGINS is split by comma, defaults to localhost:8081 and localhost:19006 outside production and to [] in production`;
  - `docs are hidden in production unless EXPOSE_API_DOCS=true`;
  - `TRUST_PROXY=true enables trustProxy`.
- [ ] **Escrever os testes que falham em `app.test.ts`** (usar `createTestApp` e `call` de `test-support/http.ts`):
  - a resposta tem `x-content-type-options: nosniff` (helmet);
  - um `Origin: https://evil.example` não recebe `access-control-allow-origin`, e `Access-Control-Allow-Private-Network` nunca aparece;
  - com `exposeApiDocs: false`, `GET /openapi.json` dá 404;
  - um body maior que 512 KB dá 413 com `{ error: "payload too large" }`, e não 500.
- [ ] **Escrever o teste que falha em `jwt-token-service.test.ts`:**
  - um token assinado com o mesmo segredo mas sem `iss`/`aud` corretos, ou com `alg: "HS512"`, é recusado (`undefined`).
- [ ] Rodar `npm test --workspace=@qqs/backend` e confirmar que esses testes falham.
- [ ] **Implementar:**
  - em `config.ts`:
    - recusar segredo com menos de 32 caracteres ou igual ao valor do `.env.example`;
    - fora de produção e sem `JWT_SECRET`, gerar `randomBytes(48).toString("base64url")`;
    - recusar PGlite em produção salvo com o opt-in;
  - em `server.ts`, logar `warn` quando o seed rodar ou quando o segredo for gerado na hora;
  - em `app.ts`:
    - remover o fallback e o header PNA;
    - `app.use(helmet())`, mas o Swagger em `/docs` precisa continuar abrindo: se a CSP do helmet quebrar o Swagger, relaxar só nessa rota;
    - `cors({ origin: corsOrigins, credentials: true })`;
    - `app.set("trust proxy", 1)` quando `trustProxy`;
    - `/openapi.json` e `/docs` só com `exposeApiDocs`;
  - no `error-handler.ts`, erros com `status` entre 400 e 499 e `expose === true` respondem com o status deles: 413 vira `"payload too large"` e os outros usam a mensagem padrão de `http-errors`;
  - no JWT, `sign` com `{ algorithm: "HS256", issuer, audience }` e `verify` com `{ algorithms: ["HS256"], issuer, audience }`.
- [ ] No `.env.example`, colocar o segredo vazio, explicar como gerar (`openssl rand -base64 48`) e listar as variáveis novas: `CORS_ORIGINS`, `EXPOSE_API_DOCS`, `TRUST_PROXY`, `ALLOW_PGLITE_IN_PRODUCTION` e `HOST`.
- [ ] Rodar os testes e o typecheck do backend e esperar tudo verde.

### Task 2: remover o cadastro público (A1)

**Arquivos:**
- Backend: `presentation/routes/auth/auth-routes.ts` (rota `/auth/register`), `auth-schemas.ts` (`RegisterBody`), `application/auth/commands/register.ts` (apagar `register()`, manter `createEmployee` e `validateEmployeeProfile`), testes em `register.test.ts` e `auth-routes.test.ts`.
- Contracts: remover `RegisterRequest` e `RegisterResponse` de `packages/contracts/src/index.ts` se só o cadastro público usar.
- Frontend:
  - apagar `frontend/app/register.tsx` e `frontend/src/modules/auth/RegisterScreen.tsx`;
  - tirar o link em `LoginScreen.tsx` e `onRegisterScreen` de `frontend/app/_layout.tsx`;
  - tirar `register` de `AuthContext.tsx` e `auth-api.ts`.

- [ ] Teste que falha em `auth-routes.test.ts`: `POST /auth/register` responde 404.
- [ ] Remover o código listado acima. `POST /admin/employees` continua sendo o único caminho de cadastro (RF-010).
- [ ] Atualizar o OpenAPI: o snapshot e os testes de `openapi.test.ts` devem passar sem a rota.
- [ ] Rodar os testes e o typecheck de backend, frontend e contracts.

### Task 3: limites de entrada e política de senha (M3)

**Arquivos:** `presentation/http/schemas.ts`, `routes/auth/auth-schemas.ts`, `routes/clients/client-schemas.ts`, `routes/visits/visit-schemas.ts`, `routes/admin/admin-schemas.ts` e `application/auth/commands/register.ts` (`createEmployee`). Se existir, também `application/auth/commands/update-employee.ts`.

**Interfaces:** em `presentation/http/schemas.ts`, exportar `LIMITS = { name: 120, email: 254, password: { min: 8, max: 72 }, shortText: 500, longText: 5000, id: 128, listItems: 50 }`. O domínio usa os seus próprios valores (8 e 72) em `createEmployee`.

- [ ] **Escrever testes que falham:**
  - nas rotas, nome com 121 caracteres em `POST /admin/employees` e `POST /clients` dá 400;
  - `description` com 5001 caracteres em `POST /visits/:id/finish` dá 400;
  - 51 fotos dão 400;
  - no caso de uso, `createEmployee` com senha de 7 caracteres e com 73 bytes lança `InvalidRegistrationError`.
- [ ] **Aplicar `.max()` em todos os campos:**
  - strings e arrays dos schemas listados;
  - `ArrivalLocationSchema` com `latitude` entre -90 e 90, `longitude` entre -180 e 180 e `accuracy` entre 0 e 100000;
  - na senha do login, aplicar só `.max(256)`, para não bloquear contas antigas.
- [ ] Rodar os testes de backend e frontend: o frontend usa senhas do seed com mais de 8 caracteres, então deve continuar verde.

### Task 4: login robusto (M4, B8)

**Arquivos:**
- Modificar: `infrastructure/security/login-rate-limiter.ts`, `routes/auth/auth-routes.ts`, `application/auth/commands/login.ts`, `infrastructure/security/bcrypt-password-hasher.ts`.
- Teste novo: `infrastructure/security/login-rate-limiter.test.ts`. Testes de login e de rota.

**Interfaces:**
- `LoginRateLimiter` passa a ter estes métodos:
  - `check(key: { ip: string; email: string }, now?: number): { allowed: boolean; retryAfterSeconds?: number }`;
  - `registerFailure(key, now?)`;
  - `registerSuccess(key)`.
- Limites:
  - 5 falhas por par IP+e-mail bloqueiam o par por 15 min;
  - 30 falhas por IP em 15 min bloqueiam o IP;
  - cada e-mail, somando todos os IPs, tem backoff exponencial a partir de 10 falhas (1 s, 2 s, 4 s até 60 s), mas não é bloqueado.
- Os mapas expiram entradas mais velhas que 15 min e têm teto de 10000 chaves (descarta as mais antigas).
- `PasswordHasher` ganha `dummyCompare(plainText: string): Promise<void>`.

- [ ] **Escrever testes que falham:**
  - 5 falhas do IP A para `x@y` bloqueiam A+`x@y`, mas não B+`x@y` (outra pessoa não consegue trancar a conta);
  - 30 falhas do IP A em e-mails diferentes bloqueiam A;
  - depois de 15 min liberam;
  - com 10001 e-mails distintos, o tamanho interno fica em 10000 ou menos;
  - em `login.test.ts`, usuário inexistente chama `hasher.dummyCompare` uma vez;
  - na rota, a resposta 429 traz o header `Retry-After`.
- [ ] **Implementar:**
  - na rota, pegar o IP por `request.ip`;
  - no bcrypt, usar custo 12 e `dummyCompare` contra um hash fixo de custo 12 gerado uma vez no módulo.
- [ ] Rodar os testes e o typecheck do backend.

### Task 5: refresh tokens com hash, consumo atômico e detecção de reuso (M5)

**Arquivos:**
- Modificar: `infrastructure/db/schema.ts` (`refreshTokens`), `infrastructure/persistence/drizzle-refresh-token-repository.ts`, `application/auth/ports.ts`, `application/auth/commands/{login,refresh,logout}.ts`.
- Criar: uma nova migração gerada.
- Testes: `drizzle-auth-repositories.test.ts`, `refresh.test.ts`.

**Interfaces:**
- Tabela `refresh_tokens` com estas colunas:
  - `token_hash text primary key`;
  - `user_id`;
  - `family_id text not null`;
  - `expires_at`;
  - `consumed_at timestamp null`.
- A migração apaga as linhas antigas, o que obriga todo mundo a refazer o login uma vez.
- `RefreshTokenRepository` passa a ter:
  - `save(token: string, entry: { userId; familyId: string; expiresAt })`;
  - `consume(token: string, now: Date): Promise<{ status: "ok"; entry: StoredRefreshToken } | { status: "reused"; familyId: string } | { status: "unknown" }>`;
  - `revokeFamily(familyId: string)`;
  - `revoke(token)`.
- O hash SHA-256 é feito só dentro do repositório.
- Consumo: `UPDATE ... SET consumed_at = now WHERE token_hash = $1 AND consumed_at IS NULL RETURNING`. Sem linha atualizada, procura a linha: se existe, é `reused`; se não, `unknown`.

- [ ] **Escrever testes que falham:**
  - no repositório, a tabela não contém o token em texto puro;
  - dois `consume` em paralelo do mesmo token: exatamente um `ok`;
  - em `refresh.test.ts`, reusar um token já consumido lança `InvalidRefreshTokenError` e invalida o token novo da mesma família.
- [ ] Implementar. `login` cria um `familyId` novo (`randomUUID()`); `refresh` repassa o `familyId`.
- [ ] Gerar a migração, revisar o SQL e rodar `npm run db:check --workspace=@qqs/backend`.
- [ ] Rodar os testes e o typecheck do backend.

### Task 6: sessão na web só em memória e limpeza no logout (M6, B1)

Decisão de 2026-12-15: o produto é um app Android, e a web serve só para desenvolvimento (RS-001: "sem painel web"). Por isso não há cookie nem build web servido pelo backend.

**Arquivos:**
- Modificar `frontend/src/modules/auth/token-storage.ts`: dividir em `token-storage.ts` (nativo, SecureStore, sem mudança) e `token-storage.web.ts`, no mesmo padrão de `device-storage`.
- Modificar `frontend/src/modules/auth/AuthContext.tsx` e `frontend/src/modules/sync/key-value-storage.ts` (e as implementações, se faltar listagem de chaves).

**Interfaces e regras:**
- `token-storage.web.ts` mantém a mesma interface `tokenStorage`. `save` e `load` funcionam só em memória do módulo: nada vai para `localStorage` ou `sessionStorage`. Recarregar a página na web pede login de novo, o que é aceitável para desenvolvimento.
- No logout, o `AuthContext` apaga do `deviceStorage` todas as chaves com prefixo `${userId}:`. Isso vale no Android e na web. Se o `KeyValueStorage` não listar chaves, acrescentar `keys(): Promise<string[]>` às implementações (SQLite kv-store e browser).

- [ ] **Escrever testes que falham:**
  - `token-storage.web`: depois de `save`, o `localStorage` não tem `qqs.accessToken` nem `qqs.refreshToken`, e `load` devolve a sessão salva;
  - logout: com as chaves `u1:visits`, `u1:queue` e `u2:visits` no fake de `KeyValueStorage`, sobra só `u2:visits`.
- [ ] Implementar e rodar os testes e o typecheck do frontend.

### Task 7: concorrência nas visitas com versão otimista (M1)

**Arquivos:**
- Modificar: `infrastructure/db/schema.ts` (`visits.version integer not null default 1`), `drizzle-visit-repository.ts`, `test-support/in-memory-visit-repository.ts`, `domain/visits/visit.ts` e `application/admin/commands/admin-actions.ts` (reassign).
- Criar: uma migração.

**Interfaces:**
- `Visit` ganha `version?: number`, preenchido na leitura.
- `VisitRepository.save(visit)`:
  - sem linha com esse id, faz `INSERT` com `version = 1`;
  - caso contrário, faz `UPDATE ... SET ..., version = version + 1 WHERE id = $id AND version = $visit.version`;
  - com 0 linhas afetadas, lança `VisitChangedConcurrentlyError extends ConflictError` (domínio, mensagem `"visit was changed concurrently"`).
- O reassign continua usando `save`, mas a partir da visita lida, alterando só `employeeId` e `employeeIds`.

- [ ] **Escrever testes que falham no repositório (`drizzle-visit-repository.test.ts`):**
  - ler a mesma visita duas vezes e salvar a primeira cópia funciona;
  - salvar a segunda cópia lança `VisitChangedConcurrentlyError`;
  - a linha mantém o check-out da primeira gravação.
- [ ] Teste em `start-visit.test.ts` e `finish-visit.test.ts`: uma retentativa com o mesmo `operationId` depois de um conflito devolve a visita aplicada (Foco da revisão, item 2).
- [ ] Implementar o fake em memória com a mesma regra de versão.
- [ ] Gerar a migração, revisar o SQL e rodar os testes.

### Task 8: plausibilidade dos dados do aparelho (M2)

**Arquivos:**
- Modificar: `domain/visits/arrival.ts`, `application/visits/commands/{start-visit,finish-visit}.ts`, `presentation/routes/visits/visit-routes.ts` (repassar `clock` e `users`) e `visit-schemas.ts` (`VisitPhotoSchema.uri`).

**Interfaces:**
- No domínio, `isPlausibleDeviceTime(at: string, now: Date): boolean` aceita desde `now - 7 dias` até `now + 5 min`.
- `startVisit` e `finishVisit` recebem `now: Date` (vindo de `clock.now()`) e lançam `ValidationError` quando:
  - o horário não é plausível;
  - `finishedAt < arrivedAt`;
  - `departure location` não passa em `isValidArrivalData`.
- No `finishVisit`, a equipe de acompanhantes é resolvida por id: cada `attendants[i].id` precisa ser um usuário ativo. `name`, `email` e `role` gravados vêm do banco e não do aparelho. Id desconhecido lança `EmployeeNotFoundError`.
- No raio, `evaluateRadius` conta como fora quando `accuracy > client.radiusMeters`, mesmo com a distância dentro do raio.
- Em `VisitPhotoSchema.uri`, só são aceitos os prefixos `file:`, `content:`, `ph:`, `https:` e `data:image/jpeg;base64,`, com no máximo 400000 caracteres. Antes de restringir, conferir em `frontend/src/modules/visits` quais esquemas o aparelho realmente manda.

- [ ] **Escrever testes que falham:**
  - `finishedAt` 8 dias no passado é recusado e 7 dias menos 1 minuto passa;
  - 6 minutos no futuro é recusado;
  - `finishedAt` antes do `arrivedAt` é recusado;
  - latitude 9999 na saída é recusada;
  - acompanhante com `role: "supervisor"` falso no body é gravado com o `role` real;
  - id inexistente dá 404;
  - accuracy 5000 com raio 100 dá `outsideRadius: true`;
  - uri `javascript:alert(1)` dá 400.
- [ ] Implementar e rodar os testes de backend e frontend: o frontend pode precisar ajustar fixtures com horários antigos.

### Task 9: visibilidade de funcionários e empresas (M8, B5, B9)

**Arquivos:** `application/auth/queries/list-employees.ts`, `routes/visits/visit-routes.ts` (`GET /employees`), `application/clients/queries/client-queries.ts` (`getClient`), `routes/clients/client-routes.ts` e `application/visits/commands/create-visit.ts`.

**Interfaces:**
- `listEmployees(users, actor?: Actor)`: o técnico recebe só os usuários ativos com `role === "employee"`; o supervisor recebe todos os ativos. Supervisores deixam de aparecer para técnicos.
- `getClient(repository, id, actor: Actor)`: empresa inativa dá `ClientNotFoundError` quando `actor.role !== "supervisor"`.
- `createVisit`: na equipe pedida pelo supervisor, todos precisam ter `role === "employee"`, como no reassign.

- [ ] **Escrever testes que falham:**
  - técnico em `GET /employees` não vê `admin1@qqs.app`;
  - técnico em `GET /clients/<inativa>` recebe 404 e supervisor recebe 200;
  - supervisor criando visita com `employeeIds: ["admin-2"]` recebe 404.
- [ ] Implementar e rodar os testes. O frontend usa `/employees` para escolher acompanhantes e continua funcionando.

### Task 10: idempotência por ator e ids imprevisíveis (B3, B4)

**Arquivos:**
- Backend: `infrastructure/db/schema.ts` (`processed_operations.actor_id text`), uma migração, `application/common/idempotency.ts`, `drizzle-idempotency-store.ts`, `test-support/in-memory-idempotency-store.ts`, os chamadores de `runOnce` e `visit-schemas.ts` (`CreateVisitBody.id`).
- Frontend: `modules/visits/start-visit.ts` e `finish-visit.ts` (`operationIdFor`).

**Interfaces:**
- `runOnce(store, { operationId, action, actorId }, execute)`.
- `IdempotencyStore` passa a ter:
  - `find(operationId)`, que devolve `{ action, actorId, result }`;
  - `save(operationId, action, actorId, result)`.
- Se o registro existe com `action` ou `actorId` diferente, lança `OperationIdReusedError` (409, o erro que já existe em `domain/visits/visit.ts`).
- `CreateVisitBody.id` vira `z.uuid().optional()`.
- No frontend, `operationIdFor` gera `visit-start:${visitId}:${createLocalId()}`, usando o gerador que já existe em `modules/sync/local-id.ts`. O id é criado uma vez e gravado na fila, então as retentativas reutilizam o mesmo.

- [ ] **Escrever testes que falham:**
  - `resolveAlert` com o `operationId` de um reschedule anterior dá 409;
  - o mesmo `operationId` vindo de outro supervisor dá 409;
  - `POST /visits` com `id: "visit-001"` dá 400;
  - no frontend, dois `startVisit` no mesmo instante geram `operationId` diferentes.
- [ ] Implementar, gerar a migração e rodar os testes de backend e frontend.

### Task 11: limite do período no histórico, CSV e dashboard (B10)

**Arquivos:** `routes/admin/admin-schemas.ts` e `application/admin/queries/{search-visit-history,export-visit-history}.ts`.

**Interfaces:** o período pedido não pode passar de 366 dias. Sem período, vale o padrão atual se for limitado; se o padrão for ilimitado, usar os últimos 90 dias. Período maior lança `ValidationError("period too long")`.

- [ ] Teste que falha: `from` e `to` com 400 dias de diferença dão 400.
- [ ] Implementar e rodar os testes.

### Task 12: mapa nativo sem injeção (M7)

**Arquivos:** `frontend/src/shared/ui/components/LocationMap.tsx`. Teste novo: `LocationMap.test.ts`, sobre uma função pura extraída.

**Interfaces:** extrair `buildOpenStreetMapHtml(input: { latitude: number; longitude: number; label: string }): string` para `frontend/src/shared/ui/components/open-street-map-html.ts`.
- O rótulo entra como string JSON com `<`, `>` e `&` escapados para `<`, `>` e `&`, e é usado via `document.createTextNode` no popup (nunca como HTML).
- Os números passam por `Number.isFinite`.
- Leaflet com `integrity` e `crossorigin`, com o hash SRI calculado do arquivo real. Sem rede, deixar `TODO` em inglês e registrar a pendência aqui.

Na `WebView`:
- `originWhitelist={["about:blank"]}`;
- `onShouldStartLoadWithRequest` permitindo só `about:blank` e os hosts de tile do OSM;
- `javaScriptCanOpenWindowsAutomatically={false}`.

- [ ] Teste que falha: `buildOpenStreetMapHtml({ label: "</script><img src=x onerror=alert(1)>" })` não contém `</script><img` nem `onerror=` fora de string escapada.
- [ ] Implementar e rodar os testes e o typecheck do frontend.

### Task 13: material do cliente fora do git e documentação (B12)

**Arquivos:** `.gitignore`, `README.md`, `docs/arquitetura/ARQ-001-qqs-app.md` (seção de segurança, se existir).

- [ ] Rodar `git rm --cached "Check List_GASES DA AMAZONIA.pdf" "Check List_GASES DA AMAZONIA (1).pdf"` e `git rm -r --cached transcricoes`, e adicionar ao `.gitignore` os padrões `Check List_*.pdf` e `transcricoes/`. Confirmar com `ls` que os arquivos continuam no disco.
- [ ] Documentar no README:
  - as variáveis de ambiente novas;
  - o modo de produção (`NODE_ENV=production`, `JWT_SECRET`, `DATABASE_URL`, `TRUST_PROXY`);
  - o aviso de que os arquivos tirados do git continuam no histórico.
- [ ] Rodar `npm run verify` na raiz e esperar tudo verde.

### Task 14: endurecimento do app Android

O produto é um app Android. O nativo é o caminho principal, e a web fica secundária.

**Arquivos:** `frontend/app.json` e um novo `frontend/eas.json`.

- [ ] **Configurar o `app.json`:**
  - `android.package` (por exemplo `com.quimiquality.qqs`, confirmar o nome com a dona antes);
  - `android.allowBackup: false`, para que o SecureStore e a fila offline não saiam do aparelho no backup em nuvem;
  - `android.blockedPermissions` com as permissões que os plugins pedem e o app não usa (por exemplo `android.permission.RECORD_AUDIO` do image-picker): conferir no manifesto gerado por `npx expo prebuild --platform android --no-install` num diretório temporário;
  - `android.permissions` só com localização em primeiro plano. Sem `ACCESS_BACKGROUND_LOCATION`, a menos que algum requisito peça.
- [ ] Confirmar que não há `usesCleartextTraffic: true` nem plugin que libere HTTP: em release, a API precisa ser HTTPS.
- [ ] No `eas.json`, criar os perfis `preview` (APK interno) e `production` (AAB), com `EXPO_PUBLIC_API_URL` por perfil, sempre `https://`.
- [ ] Rodar o typecheck e os testes do frontend. Na revisão em aparelho Android real, registrar se foi feita ou não.

---

## Progresso

(preencher ao concluir cada tarefa: data, verificação rodada, pendências)

2026-12-15: tarefas 0 a 14 concluídas, cada uma com revisão independente (as tarefas 8 a 14 em revisão conjunta), mais revisão geral final e uma leva de correções. `npm run verify` passou por completo.

Decisões tomadas durante a execução:
- Logout preserva a fila de sincronização pendente.
- Acompanhante desconhecido é descartado.
- Saída antes da chegada vale com duração 0.
- Precisão ruim do GPS só sinaliza `outsideRadius`.
- Horário do aparelho no futuro é ajustado para o do servidor.
- Conflito de versão é retentado no servidor até 3 vezes.

Pendências:
- confirmar `android.package` e a URL real da API no `eas.json`;
- testar em aparelho Android real;
- ~~avaliar o que fazer com a fila parada há mais de 7 dias;~~ resolvido: o limite saiu, e a sincronização com mais de 24 horas de atraso fica visível ao supervisor (`lateSync`);
- ~~implementar a renovação de sessão no app~~ resolvido: renovação automática com uma requisição de refresh por vez;
- ~~aceitar por alguns segundos o refresh token anterior quando a resposta da renovação se perde (sinal fraco), para não deslogar o técnico;~~ resolvido: janela de 60 segundos para repetir a renovação enquanto o sucessor ainda não foi usado;
- criar a limpeza periódica de refresh tokens consumidos;
- serializar por família (advisory lock) a rotação e a revogação de refresh tokens, para fechar a corrida rara entre as duas;
- ~~resolver as 3 vulnerabilidades moderadas do Expo~~ resolvido com `overrides` do `minimatch` no `package.json`; dependências de produção sem vulnerabilidades.
