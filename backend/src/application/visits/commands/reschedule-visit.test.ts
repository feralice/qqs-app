import { test } from "node:test";
import assert from "node:assert/strict";

import type { Actor } from "../../../domain/common/actor.js";
import { ConflictError, ValidationError, OperationIdReusedError } from "../../../domain/common/errors.js";
import { VisitNotFoundError, type Visit } from "../../../domain/visits/visit.js";
import { InMemoryIdempotencyStore } from "../../../test-support/in-memory-idempotency-store.js";
import { InMemoryVisitRepository } from "../../../test-support/in-memory-visit-repository.js";
import { rescheduleVisit } from "./reschedule-visit.js";

const supervisor: Actor = { sub: "admin-1", role: "supervisor" };
const tech: Actor = { sub: "tech-1", role: "employee" };
const other: Actor = { sub: "tech-9", role: "employee" };

async function setup(visit: Partial<Visit> = {}) {
  const visits = new InMemoryVisitRepository();
  await visits.save({
    id: "visit-1", clientId: "client-1", employeeId: "tech-1", employeeIds: ["tech-1", "tech-2"],
    status: "assigned", scheduledFor: "2026-10-05T13:00:00.000Z", ...visit,
  });
  const deps = { visits, idempotency: new InMemoryIdempotencyStore(), clock: { now: () => new Date("2026-10-04T10:00:00.000Z") } };
  return { visits, deps };
}

const input = (actor = tech, extra = {}) => ({
  actor, visitId: "visit-1", scheduledFor: "2026-10-08T14:00:00.000Z", reason: "Cliente em reunião", operationId: "op-1", ...extra,
});

test("technician of the team reschedules and the history keeps the old date, reason and author", async () => {
  const { deps } = await setup();
  const visit = await rescheduleVisit(deps, input());
  assert.equal(visit.scheduledFor, "2026-10-08T14:00:00.000Z");
  assert.deepEqual(visit.reschedules, [{
    from: "2026-10-05T13:00:00.000Z", to: "2026-10-08T14:00:00.000Z",
    reason: "Cliente em reunião", byUserId: "tech-1", at: "2026-10-04T10:00:00.000Z",
  }]);
});

test("supervisor can reschedule any visit and history accumulates", async () => {
  const { deps } = await setup();
  await rescheduleVisit(deps, input(tech, { operationId: "op-1" }));
  const visit = await rescheduleVisit(deps, input(supervisor, { operationId: "op-2", scheduledFor: "2026-10-09T09:00:00.000Z", reason: "Equipe sem carro" }));
  assert.equal(visit.reschedules?.length, 2);
  assert.equal(visit.reschedules?.[1]?.byUserId, "admin-1");
});

test("technician outside the team gets not found", async () => {
  const { deps } = await setup();
  await assert.rejects(rescheduleVisit(deps, input(other)), VisitNotFoundError);
});

test("a reason is required", async () => {
  const { deps } = await setup();
  await assert.rejects(rescheduleVisit(deps, input(tech, { reason: "   " })), ValidationError);
});

test("an invalid date is rejected", async () => {
  const { deps } = await setup();
  await assert.rejects(rescheduleVisit(deps, input(tech, { scheduledFor: "amanhã" })), ValidationError);
});

test("only visits that have not started can be rescheduled", async () => {
  const { deps } = await setup({ status: "in_progress" });
  await assert.rejects(rescheduleVisit(deps, input()), ConflictError);
});

test("retrying the same operation does not add a second history entry", async () => {
  const { deps } = await setup();
  await rescheduleVisit(deps, input());
  const again = await rescheduleVisit(deps, input());
  assert.equal(again.reschedules?.length, 1);
});

test("reusing an operation id for another visit is refused instead of returning that visit", async () => {
  const { deps, visits } = await setup();
  await visits.save({ id: "visit-2", clientId: "client-1", employeeId: "tech-1", employeeIds: ["tech-1"], status: "assigned", scheduledFor: "2026-10-06T13:00:00.000Z" });
  await rescheduleVisit(deps, input());
  await assert.rejects(rescheduleVisit(deps, input(tech, { visitId: "visit-2" })), OperationIdReusedError);
});

test("another technician cannot replay an operation id to read a visit", async () => {
  const { deps } = await setup();
  await rescheduleVisit(deps, input());
  await assert.rejects(rescheduleVisit(deps, input(other)), VisitNotFoundError);
});

test("moving to the same date does not add a history entry", async () => {
  const { deps } = await setup();
  const visit = await rescheduleVisit(deps, input(tech, { scheduledFor: "2026-10-05T13:00:00.000Z" }));
  assert.equal(visit.reschedules, undefined);
});

test("history keeps only the 50 most recent entries", async () => {
  const { deps } = await setup();
  let visit: Visit | undefined;
  for (let index = 0; index < 55; index++) {
    visit = await rescheduleVisit(deps, input(tech, {
      operationId: `op-${index}`,
      scheduledFor: new Date(Date.UTC(2026, 10, 1 + index, 13)).toISOString(),
    }));
  }
  assert.equal(visit?.reschedules?.length, 50);
  assert.equal(visit?.reschedules?.at(-1)?.reason, "Cliente em reunião");
});

test("reschedule re-reads inside the idempotent operation when another write lands between read and save", async () => {
  const { RacingVisitRepository } = await import("../../../test-support/racing-visit-repository.js");
  const visits = new RacingVisitRepository();
  await visits.save({ id: "visit-1", clientId: "client-1", employeeId: "tech-1", employeeIds: ["tech-1"], status: "assigned", scheduledFor: "2026-10-05T13:00:00.000Z" });
  visits.race(1, (visit) => ({ ...visit, employeeIds: ["tech-1", "tech-2"] }));
  const idempotency = new InMemoryIdempotencyStore();
  let records = 0;
  const countingStore = { find: idempotency.find.bind(idempotency), save: <T>(operationId: string, action: string, actorId: string, result: T) => { records += 1; return idempotency.save(operationId, action, actorId, result); } };
  const deps = { visits, idempotency: countingStore, clock: { now: () => new Date("2026-10-04T10:00:00.000Z") } };

  const visit = await rescheduleVisit(deps, input());

  assert.equal(visit.scheduledFor, "2026-10-08T14:00:00.000Z");
  assert.deepEqual(visit.employeeIds, ["tech-1", "tech-2"]);
  assert.equal(visit.reschedules?.length, 1);
  assert.equal(visits.saveAttempts, 2);
  assert.equal(records, 1);
});

test("reschedule gives up after three conflicting attempts without recording the operation", async () => {
  const { RacingVisitRepository } = await import("../../../test-support/racing-visit-repository.js");
  const { VisitChangedConcurrentlyError } = await import("../../../domain/visits/visit.js");
  const visits = new RacingVisitRepository();
  await visits.save({ id: "visit-1", clientId: "client-1", employeeId: "tech-1", status: "assigned", scheduledFor: "2026-10-05T13:00:00.000Z" });
  visits.race(Number.POSITIVE_INFINITY);
  const idempotency = new InMemoryIdempotencyStore();
  const deps = { visits, idempotency, clock: { now: () => new Date("2026-10-04T10:00:00.000Z") } };

  await assert.rejects(rescheduleVisit(deps, input()), VisitChangedConcurrentlyError);
  assert.equal(visits.saveAttempts, 3);
  assert.equal(await idempotency.find("op-1"), undefined);
});
