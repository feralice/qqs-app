import type { OperationId } from "@qqs/contracts";

import type { Actor } from "../../../domain/common/actor.js";
import {
  InvalidScheduleDateError,
  OperationIdReusedError,
  RescheduleReasonRequiredError,
  VisitNotReschedulableError,
  type Visit,
} from "../../../domain/visits/visit.js";
import type { Clock } from "../../common/clock.js";
import { runOnce, type IdempotencyStore } from "../../common/idempotency.js";
import type { VisitRepository } from "../ports.js";
import { getVisibleVisit } from "../queries/visit-queries.js";

// Evita que o histórico (devolvido em toda resposta) cresça sem limite.
const MAX_HISTORY = 50;

export type RescheduleVisitDeps = {
  visits: Pick<VisitRepository, "findById" | "save">;
  idempotency: IdempotencyStore;
  clock: Clock;
};

export type RescheduleVisitInput = {
  actor: Actor;
  visitId: string;
  scheduledFor: string;
  reason: string;
  operationId: OperationId;
};

// Técnico da equipe e supervisor reagendam; a visibilidade limita o técnico à própria equipe.
export async function rescheduleVisit(deps: RescheduleVisitDeps, input: RescheduleVisitInput): Promise<Visit> {
  // Autorização antes da idempotência: repetir um operationId nunca devolve visita que o ator não enxerga.
  const visit = await getVisibleVisit(deps.visits, input.visitId, input.actor);

  const result = await runOnce(deps.idempotency, input.operationId, "visit.reschedule", async () => {
    if (visit.status !== "assigned") throw new VisitNotReschedulableError();
    const reason = input.reason.trim();
    if (!reason) throw new RescheduleReasonRequiredError();
    const target = new Date(input.scheduledFor);
    if (Number.isNaN(target.getTime())) throw new InvalidScheduleDateError();

    const scheduledFor = target.toISOString();
    if (scheduledFor === visit.scheduledFor) return visit;
    return deps.visits.save({
      ...visit,
      scheduledFor,
      reschedules: [
        ...(visit.reschedules ?? []),
        { from: visit.scheduledFor, to: scheduledFor, reason, byUserId: input.actor.sub, at: deps.clock.now().toISOString() },
      ].slice(-MAX_HISTORY),
    });
  });
  if (result.id !== input.visitId) throw new OperationIdReusedError();
  return result;
}
