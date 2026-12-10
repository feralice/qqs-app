# Redesign visual e de usabilidade: plano de implementação

> **Para agentes:** use superpowers:executing-plans. Passos com checkbox (`- [ ]`).

**Objetivo:** aplicar a paleta "Lagoa", o layout responsivo, a navegação por abas do supervisor e o novo cadastro de empresa em todo o frontend.

**Arquitetura:** tokens em `src/shared/ui/theme.ts`; peças de layout em `src/shared/ui/layout`; componentes base em `src/shared/ui/components`; telas migradas módulo a módulo. Nenhuma mudança em backend ou contratos.

**Stack:** Expo 58, expo-router, React Native 0.88, react-native-web, testes com `node:test` + `react-test-renderer`.

**Spec:** `docs/superpowers/specs/2026-12-09-redesign-visual-ux-design.md`

## Restrições globais

- Sem commits: a dona do projeto pede quando quiser.
- Textos em português, sem o caractere U+2014.
- Estilos em `*.styles.ts`; inline só para valor dinâmico.
- Nenhuma dependência nova.
- Ao fim de cada tarefa: `npm test --workspace=@qqs/frontend` e `npm run typecheck --workspace=@qqs/frontend` verdes.
- Base inicial: 103 testes passando, typecheck limpo.

## Foco de revisão

1. CEP com menos de 8 dígitos, inexistente (`{"erro": true}`) ou sem rede: campos continuam editáveis e o cadastro não trava.
2. Empresa antiga com endereço em texto único: abrir e salvar sem tocar no endereço preserva texto e coordenadas.
3. Nome muito longo de empresa ou técnico em 320 px: texto corta com reticências, selo e ícones continuam visíveis.
4. Técnico sem rede: banner de pendentes aparece e "Sincronizar" continua acionável.
5. Supervisor acessando `/admin/history` ou `/admin/visit/<id>` direto: rota abre acima das abas, com voltar.

---

### Tarefa 1: tokens e paleta

**Arquivos:** `src/shared/ui/theme.ts`, `theme.test.ts`, `tokens.test.ts` (novo).

**Produz:** `theme.colors.{primary, primaryDark, primarySoft, accent, accentSoft, text, textMuted, textSubtle, background, surface, surfaceAlt, border, borderStrong, success, successSoft, warning, warningSoft, danger, dangerSoft, white}`; `theme.spacing.{xxs..xxl}`; `theme.radius.{sm,md,lg,xl,pill}`; `theme.font.{xs,sm,md,lg,xl,display}`; `theme.fonts.{regular,semibold,display}`; `theme.shadow.card`. `colors` exportado passa a ser a paleta Lagoa (valores da spec).

- [ ] `theme.test.ts` verifica os valores da paleta Lagoa da spec.
- [ ] `tokens.test.ts`: percorre `src/**/*.styles.ts` e falha com `#[0-9a-fA-F]{3,8}`, `fontSize: <número>` ou `borderRadius: <número>`.
- [ ] Os aliases antigos (`corporateBlue`, `ink`, `line` etc.) são removidos, e cada uso é migrado nas tarefas seguintes. O teste de tokens só precisa passar no fim da Tarefa 10.

### Tarefa 2: layout responsivo

**Arquivos:** `src/shared/ui/layout/{layout.ts, LayoutProvider.tsx, Screen.tsx, Grid.tsx, layout.test.tsx}`.

**Produz:** `layoutFor(width: number): { width; size: "compact" | "regular"; gutter: 12 | 16 }`; `useLayout()`; `<LayoutProvider width>`; `<Screen scroll? keyboard? footer?>` com `maxWidth 560` e padding lateral igual ao gutter; `<Grid columns=2 gap>` com uma coluna em `compact`.

- [ ] Testes: `layoutFor` em 320, 359, 360 e 412; `Grid` com 2 colunas em 400 e 1 em 340; `Screen` com `maxWidth` 560.

### Tarefa 3: componentes base

**Arquivos:** em `src/shared/ui/components`: `Button` (variantes `primary | secondary | ghost | danger`, `icon?`, `fullWidth?`, altura mínima 48), `TextField` (`hint?`, `icon?`, `mask?: (text) => string`), `Card`, `Section`, `EmptyState`, `Banner` (`tone: info | success | warning | danger`, `actionLabel?`, `onAction?`), `SegmentedControl<T>`, `SearchField`, `Collapsible`, `ScreenHeader` (`title`, `onBack?`, `action?: { label; icon; onPress }`), `BottomSheet` (`visible`, `title`, `onClose`, `footer?`), `Avatar` (iniciais). Em `src/shared/format/masks.ts`: `formatCnpj`, `formatCep`, `onlyDigits`. Migração de `Badge`, `StatCard` (sem `minWidth`, sem `trend`), `WeekCalendarStrip`, `StaffPicker`, `PhotoEvidencePicker`, `LocationMap` e `ServiceReportCard` para tokens.

- [ ] Testes: máscaras (`formatCnpj("11222333000181") === "11.222.333/0001-81"`, `formatCep("69075000") === "69075-000"`, corte de excesso); `SegmentedControl` chama `onChange`; `Banner` mostra ação.

### Tarefa 4: shell, login e cadastro

**Arquivos:** `AppShell.tsx/.styles.ts` (cabeçalho `primaryDark` mais baixo, círculos decorativos `accent`, `Avatar` que abre menu com nome, perfil e "Sair da conta"), `LoginScreen`, `RegisterScreen`.

- [ ] Os testes atuais de login e cadastro continuam passando; o rótulo acessível "Sair da conta" é mantido.

### Tarefa 5: endereço e formulário de empresa

**Arquivos:** `src/modules/clients/address.ts` (+ teste), `ClientForm.tsx`, `ClientForm.styles.ts`, `ClientForm.test.tsx`.

**Produz:** `type AddressParts = { cep; street; number; complement; district; city; uf }`; `composeAddress(parts): string`, que gera `Rua, Número, Complemento, Bairro, Cidade - UF, CEP` sem as partes vazias; `lookupCep(cep, fetcher = fetch): Promise<Partial<AddressParts> | undefined>` (ViaCEP, `undefined` em erro ou `erro: true`). O `ClientForm` recebe a prop opcional `lookupCep` para teste.

- [ ] Testes de `composeAddress` e `lookupCep` (resposta válida, `erro: true`, falha de rede).
- [ ] Testes do formulário: CEP preenche rua, bairro, cidade e UF; submit envia o endereço montado; editar um campo limpa o ponto; na edição com endereço único, trocar para CEP sem alterar nada preserva o ponto; CNPJ mascarado; os botões "Localizar no mapa" e "Estou no local: usar GPS"; opcionais em `Collapsible` "Foto, estoque e sistemas". Os testes atuais são adaptados aos novos rótulos sem perder asserções.

### Tarefa 6: lista de empresas e rotas

**Arquivos:** `ClientsScreen.tsx` (+ teste), `ClientEditorScreen.tsx` (novo), `app/admin/(tabs)/clients.tsx`, `app/admin/clients/new.tsx`, `app/admin/clients/[id].tsx`.

- [ ] Testes: busca por nome e CNPJ; filtro "Ativas | Inativas | Todas"; toque no cartão chama `onOpen(id)`; o editor oferece "Inativar empresa" / "Reativar empresa".

### Tarefa 7: abas do supervisor, Início e Agenda

**Arquivos:** `app/admin/_layout.tsx` (Stack), `app/admin/(tabs)/_layout.tsx` (Tabs: Início `index`, Agenda `agenda`, Empresas `clients`, Equipe `employees`), mover `index.tsx`, `clients.tsx` e `employees.tsx` para `(tabs)`; `AdminHomeScreen` (saudação, "Agendar visita", Resumo do dia, atalhos Histórico e Mapa), `AdminAgendaScreen` (novo: calendário + lista + agendar), `AdminDashboardSummary` conforme a spec de outubro.

- [ ] Testes do Resumo: cor de Atrasadas, selo desatualizado, ícone por tipo de alerta, ordem da equipe, "Ver todos (N)", ausência de "Métricas da Operação".

### Tarefa 8: Equipe

**Arquivos:** `EmployeesScreen.tsx` (+ teste novo). Busca, cartão com `Avatar`, toque abre `BottomSheet` com "Editar" e "Desativar"; o formulário e a confirmação existentes seguem na folha.

### Tarefa 9: área do técnico

**Arquivos:** `VisitsScreen` (banner único, `SegmentedControl` "Dia | Todas", botão flutuante "Nova visita"), `VisitCard`, `VisitDetailsScreen` (seções e rodapé fixo com a ação do momento), `TechnicianCreateVisitModal` e `AdminScheduleModal` como `BottomSheet`, `ArrivalJustification`, `VisitTimer`.

- [ ] Os testes atuais seguem passando; novo teste de que pendentes e recusados aparecem num banner único.

### Tarefa 10: histórico, mapa e fechamento

**Arquivos:** `AdminHistoryScreen`, `app/admin/map.tsx`, `management.styles.ts` (removido quando não houver mais uso), demais `*.styles.ts`.

- [ ] `tokens.test.ts` passando.
- [ ] `npm run typecheck:all` e os testes dos três workspaces.
- [ ] Conferência no Expo web em 320, 360, 412 e 1280 px.
