# ADR 0007: equipe por visita e reagendamento com histórico

Status: adotada, com um limite conhecido de concorrência. Data: 2026-12-09.

## Contexto

Uma visita pode ser atendida por mais de um técnico. Técnicos e supervisores precisam remarcar quando o atendimento não é possível, e o gestor precisa saber quem remarcou, quando e por quê.

## Decisão

Equipe: a tabela `visit_employees` guarda os técnicos de cada visita com `position`. A posição 0 é o responsável e coincide com `visits.employee_id`, que continua existindo por compatibilidade. A visibilidade do técnico considera o responsável e a equipe. A migração `0003` preenche a equipe das visitas antigas.

Reagendamento: um único caso de uso, `rescheduleVisit`, usado por supervisor e técnico através de `POST /visits/:id/reschedule`. Regras: só visita `assigned`, motivo obrigatório, data válida e normalizada, mesma data não gera registro, histórico limitado às 50 entradas mais recentes. O histórico fica em `visits.reschedules` (jsonb) com data anterior, nova data, motivo, autor e instante. Uma rota paralela de reagendamento no módulo admin foi removida para não manter duas versões da mesma regra.

Idempotência e acesso: a autorização (`getVisibleVisit`) acontece antes da consulta da operação, e o resultado de uma operação só vale para a visita em que foi gravado. Reusar um `operationId` em outra visita responde 409. Início e conclusão aplicam a mesma checagem. Reatribuição valida que cada técnico existe, está ativo e tem o papel de técnico, e recusa visita concluída.

## Consequências e limites

A equipe em tabela própria permite consultar por técnico com índice. O histórico em jsonb evita uma tabela a mais, ao custo de não consultar reagendamentos de forma agregada; se o gestor precisar de relatórios, vale migrar para tabela.

Concorrência: leitura e gravação da visita não são atômicas. Um check-in simultâneo ao reagendamento pode se sobrepor. A correção prevista é uma coluna de versão com atualização condicional e resposta 409 em conflito.
