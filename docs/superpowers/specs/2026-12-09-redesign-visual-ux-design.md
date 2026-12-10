# Redesign visual e de usabilidade do app

**Status:** Aguardando aprovação da solicitante (revisado por leitura independente)  
**Data:** 09/12/2026  
**Substitui:** `2026-10-15-responsivo-design-system-design.md` (as peças de layout e o Resumo do dia daquela spec foram incorporadas aqui; o que não for citado aqui continua valendo como lá estava)

## Intenção

A solicitante considera o app feio, confuso e com "cara de IA": sem paleta definida, com botões demais, sem responsividade e com um cadastro de empresa difícil de usar, principalmente na parte de endereço. O objetivo é que o app pareça um produto profissional e que técnico e supervisor entendam cada tela sem explicação.

Tudo é entregue de uma vez (escolha da solicitante), e ela acompanha pelo Expo Go durante o trabalho.

## Metas

- Uma paleta própria, na linha água, azul e branco, aplicada por tokens em todas as telas.
- Uma ação principal clara por tela; ações secundárias recolhidas ou com peso visual menor.
- Telas que funcionam de 320 px a 430 px de largura em retrato, sem texto estourando nem botões saindo da tela.
- Um cadastro de empresa guiado, com endereço em campos separados e preenchimento pelo CEP.
- Navegação previsível: sempre se sabe onde está e como voltar.

## Fora do escopo

- Mudanças no backend, nos contratos ou no banco.
- Tema escuro, modo paisagem e layout de tablet.
- Checklist, assinatura, PDF e armazenamento de fotos (requisitos pendentes, não inventar).
- Métricas novas sem dado real.

## Antimetas

- Visual genérico de template: gradientes chamativos, emojis, sombras pesadas, muitas cores competindo.
- Esconder funcionalidade existente para "limpar" a tela. Tudo o que existe hoje continua acessível.
- Afrouxar testes existentes. Se um texto mudar, o teste acompanha o texto.

## Abordagens consideradas

1. **Por etapas, com aprovação a cada tela.** Menos retrabalho, mas mais lento.
2. **Tudo de uma vez (escolhida).** Design system, navegação e todas as telas refeitos numa só entrega; a solicitante vê o resultado no Expo conforme avança.
3. **Mockups antes do código.** Útil para escolher paleta, mas atrasa e a solicitante prefere ver no app real.

## Paleta "Lagoa"

Substitui as 6 cores de marca atuais. O teste `theme.test.ts` passa a verificar a nova paleta.

| Papel | Token | Valor |
|---|---|---|
| Azul principal | `primary` | `#0B6FB8` |
| Azul pressionado / cabeçalho | `primaryDark` | `#08528A` |
| Azul fundo suave | `primarySoft` | `#E8F2FB` |
| Água (destaque) | `accent` | `#12A4A0` |
| Água fundo suave | `accentSoft` | `#E3F5F4` |
| Texto | `text` | `#0F2A3D` |
| Texto secundário | `textMuted` | `#5A7084` |
| Texto apagado / ícones | `textSubtle` | `#93A6B7` |
| Fundo da tela | `background` | `#F4F8FB` |
| Superfície (cartões) | `surface` | `#FFFFFF` |
| Superfície alternativa | `surfaceAlt` | `#F7FAFC` |
| Borda | `border` | `#DDE7EF` |
| Borda forte | `borderStrong` | `#C4D3DF` |
| Sucesso | `success` / `successSoft` | `#1E9E6A` / `#E6F6EF` |
| Atenção | `warning` / `warningSoft` | `#C98207` / `#FDF4E3` |
| Erro | `danger` / `dangerSoft` | `#D14343` / `#FCEBEB` |

Regras de uso: azul para ações e navegação; água para destaque positivo, progresso e elementos decorativos; vermelho só para erro e ação destrutiva. Branco domina as superfícies.

### Escalas

Mantidas da spec de outubro: espaçamento `xxs 2, xs 4, sm 8, md 12, lg 16, xl 24, xxl 32`; raio `sm 8, md 12, lg 16, xl 20, pill 999`; fonte `xs 11, sm 12, md 14, lg 16, xl 20, display 26`. Fonte Manrope (já adicionada) em três pesos. Sombra única e leve (`shadow.card`) para cartões; nada de sombras empilhadas.

### Decoração

Cabeçalho com fundo `primaryDark` e duas formas circulares translúcidas em `accent`, desenhadas com `View`, sem dependência nova. Estados vazios com ícone dentro de um círculo `primarySoft`. Ícones Ionicons na variante "outline", sempre do mesmo tamanho por contexto.

## Componentes base

Ficam em `src/shared/ui`:

- `layout/`: `layoutFor`, `useLayout`, `LayoutProvider`, `Screen` e `Grid`, como na spec de outubro (largura máxima 560, gutter 12 abaixo de 360 px e 16 acima).
- `Button` com variantes `primary`, `secondary`, `ghost` e `danger`, ícone opcional, tamanho mínimo de 48 px de altura e largura total opcional.
- `TextField` com rótulo, dica, erro, ícone à esquerda e máscara opcional (CNPJ, CEP).
- `Card`, `Section` (título + conteúdo + ação opcional à direita), `EmptyState`, `Banner` (info, sucesso, atenção, erro, com ação opcional), `SegmentedControl`, `SearchField`, `Collapsible` e `ScreenHeader` (título, voltar, ação à direita).
- `Badge`, `StatCard`, `WeekCalendarStrip`, `StaffPicker`, `PhotoEvidencePicker`, `LocationMap` e `ServiceReportCard` migrados para os tokens.

Teste de tokens: falha se um `*.styles.ts` tiver cor hex, `fontSize` ou `borderRadius` numérico fora de `theme.ts`.

## Navegação

### Supervisor: abas inferiores

`app/admin` vira um grupo de abas do expo-router com quatro abas: **Início**, **Agenda**, **Empresas** e **Equipe**. Histórico e Mapa ficam acessíveis pelo Início, como atalhos. Detalhe da visita continua em pilha, acima das abas. Isso substitui a grade "Módulos do Sistema".

### Técnico: tela única

O técnico tem uma tela principal (Minhas visitas) e o detalhe. Não ganha abas.

### Cabeçalho

`AppShell` fica mais baixo: logo, nome da tela à esquerda e um avatar com as iniciais à direita. O toque no avatar abre um menu com nome, perfil e "Sair". Telas internas usam `ScreenHeader` com seta de voltar.

## Telas

### Login e Cadastro

Fundo `background` com a faixa decorativa do cabeçalho no topo, logo, cartão branco com os campos e um único botão principal. Link para a outra tela abaixo do botão. Mostrar/ocultar senha com ícone no campo.

### Início do supervisor

1. Saudação curta e data de hoje.
2. Botão principal "Agendar visita".
3. Resumo do dia como na spec de outubro: quatro `StatCard` em `Grid`, alertas críticos e Equipe em campo.
4. Atalhos discretos para Histórico e Mapa.

As "Métricas da Operação" com valores fixos saem.

### Agenda do supervisor

Calendário semanal no topo e a lista de visitas do dia escolhido. Agendar visita também fica aqui, num botão no `ScreenHeader`.

### Empresas

- Lista com busca por nome ou CNPJ e filtro `SegmentedControl` "Ativas | Inativas | Todas".
- Cartão compacto: foto pequena (ou iniciais), nome, endereço completo numa linha com reticências e selo de status. Cidade e UF não são extraídas do texto, para não mostrar dado errado. O toque abre a empresa.
- "Nova empresa" é o botão no `ScreenHeader`.
- Formulário em tela própria (rota `admin/clients/new` e `admin/clients/[id]`), não mais aberto dentro da lista.
- Inativar/Reativar fica no fim do formulário de edição, como ação `danger`/`secondary` separada do salvar.

### Formulário de empresa

Seções numeradas, todas visíveis, numa coluna:

1. **Dados da empresa:** razão social e CNPJ com máscara automática.
2. **Endereço:** CEP com máscara; ao completar 8 dígitos, busca no ViaCEP e preenche rua, bairro, cidade e UF. Número e complemento ficam para o usuário. Campos editáveis à mão se o CEP falhar ou não existir. O texto enviado ao backend é montado como `Rua, Número, Complemento, Bairro, Cidade - UF, CEP`, omitindo partes vazias.
3. **Local do check-in:** um botão principal "Localizar no mapa" (geocodifica o endereço montado) e um secundário "Estou no local: usar GPS". Com o ponto definido, mostra a prévia do `LocationMap` e um texto "Ponto definido"; "Abrir no Google Maps" vira um ícone na prévia. Editar qualquer campo de endereço limpa o ponto, como hoje.
4. **Opcionais**, em `Collapsible` fechado por padrão no cadastro e aberto na edição quando houver dados: foto, estoque de produtos e sistemas (sistemas só no cadastro, como hoje).

Rodapé fixo com o botão "Salvar empresa". Erros aparecem abaixo do campo e, ao salvar com erro, a tela rola até o primeiro erro.

Na edição de uma empresa existente, o endereço salvo é um texto só. Ele aparece num campo único "Endereço" com o link "Preencher pelo CEP", que troca para os campos separados. Só a troca não apaga o ponto de check-in salvo; o ponto só é limpo quando o texto de endereço montado mudar de fato.

### Equipe

Lista com busca e cartão com iniciais, nome e e-mail, sem selo de status (o contrato `EmployeeSummary` não tem esse dado). O toque no cartão abre uma folha inferior com "Editar" e "Desativar"; o formulário e a confirmação de desativação atuais continuam iguais, só migram para a folha. "Adicionar técnico" fica no `ScreenHeader`.

### Histórico e Mapa

Migração visual para os tokens e `ScreenHeader`, sem mudança de funcionalidade.

### Minhas visitas (técnico)

- Um único `Banner` de sincronização: pendentes (info, ação "Sincronizar") ou recusados (erro). Substitui as duas caixas atuais.
- Calendário semanal e `SegmentedControl` "Dia | Todas" no lugar do botão "Ver todas / Filtrar por dia".
- "Nova visita" vira um botão flutuante redondo no canto inferior direito, com rótulo acessível.
- `VisitCard` com horário em destaque à esquerda, nome e endereço à direita, selo de status.

### Detalhe da visita

Cabeçalho com nome da empresa e status. Conteúdo em seções (`Section`): local, sistemas, fotos, relatório. A ação do momento ("Registrar chegada" ou "Marcar saída") fica num rodapé fixo, sempre visível.

### Modais de agendamento

`AdminScheduleModal` e `TechnicianCreateVisitModal` viram folhas que sobem do rodapé (`Modal` com `animationType="slide"`), com título, campos e um botão principal no rodapé.

## Restrições

- Código em TypeScript no padrão existente: estilos em `*.styles.ts`, sem estilo inline exceto valores dinâmicos.
- Nenhuma dependência nova, exceto se o grupo de abas exigir algo além do expo-router já instalado.
- O ViaCEP é chamado direto do app (`https://viacep.com.br/ws/<cep>/json/`); só o CEP sai do aparelho. Falha ou ausência de rede não bloqueia o cadastro.
- Textos em português, sem o caractere U+2014.
- `npm test --workspace=@qqs/frontend` e `npm run typecheck:all` verdes no fim.

## Testes

- Os da spec de outubro (layout, Grid, Screen, Resumo do dia, teste de tokens).
- Formulário de empresa: máscara de CNPJ e CEP; preenchimento pelo CEP com fetch falso; montagem do texto de endereço; limpeza do ponto ao editar endereço; erro de CEP não bloqueia.
- Empresas: busca e filtro de status.
- Minhas visitas: banner único e `SegmentedControl`.
- Testes de tela existentes atualizados apenas no texto.

## Verificação visual

Conferência no Expo web em 320, 360 e 412 px e em 1280 px. A conferência no aparelho fica com a solicitante, pelo Expo Go; o relatório separa o que foi visto do que ficou pendente.

## Ponto de partida e rotas

- A base é a árvore de trabalho atual, incluindo as alterações sem commit (Funcionários, Histórico, Mapa, `admin/visit`, fonte Manrope). Nada da spec de outubro foi implementado ainda; as peças de layout são criadas aqui.
- As abas usam um grupo de rotas do expo-router (por exemplo `app/admin/(tabs)/`), de modo que as URLs existentes (`/admin`, `/admin/clients`, `/admin/employees`, `/admin/history`, `/admin/map`, `/admin/visit/[id]`) continuam funcionando. Agenda ganha `/admin/agenda`. Histórico, Mapa, detalhe da visita e formulário de empresa ficam em pilha acima das abas.

## Deixado para quem implementa

- Ordem de migração dos arquivos e divisão em tarefas.
- Detalhes finos de espaçamento dentro da escala.
- Escolha dos ícones Ionicons de cada atalho, desde que na variante outline.
