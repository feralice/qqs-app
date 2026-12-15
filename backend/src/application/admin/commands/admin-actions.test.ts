import { test } from "node:test";
import assert from "node:assert/strict";

import { InMemoryIdempotencyStore } from "../../../test-support/in-memory-idempotency-store.js";
import { ConflictError, OperationIdReusedError } from "../../../domain/common/errors.js";
import { EmployeeNotFoundError, type Visit } from "../../../domain/visits/visit.js";
import { createAdminActions } from "./admin-actions.js";

const users = {
  findById: async (id: string) =>
    id === "e-9" ? { id, active: false, role: "employee" as const }
    : id === "ghost" ? undefined
    : { id, active: true, role: "employee" as const },
};

function repository(initial?: Visit): { findById: (id: string) => Promise<Visit | undefined>; save: (visit: Visit) => Promise<Visit> } {
  let current = initial;
  return {
    findById: async () => current,
    save: async (visit) => {
      current = visit;
      return visit;
    },
  };
}

test("reassignVisit changes the responsible employee", async () => {
  const actions = createAdminActions(
    repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }),
    new InMemoryIdempotencyStore(),
    users,
  );

  const result = await actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-2", actorId: "sup-1" });

  assert.equal(result.employeeId, "e-2");
});

test("resolveAlert is idempotent", async () => {
  const actions = createAdminActions(
    repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }),
    new InMemoryIdempotencyStore(),
    users,
  );

  assert.deepEqual(await actions.resolveAlert({ alertId: "a-1", operationId: "op-3", actorId: "sup-1" }), { alertId: "a-1", resolved: true });
  assert.deepEqual(await actions.resolveAlert({ alertId: "a-1", operationId: "op-3", actorId: "sup-1" }), { alertId: "a-1", resolved: true });
});

test("a repeated operation is not reapplied after a restart", async () => {
  const store = new InMemoryIdempotencyStore();
  const visits = repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" });
  const input = { visitId: "v-1", employeeId: "e-2", operationId: "op-4", actorId: "sup-1" };
  await createAdminActions(visits, store, users).reassignVisit(input);
  await createAdminActions(visits, store, users).reassignVisit({ ...input, operationId: "op-5", employeeId: "e-3" });

  const replayed = await createAdminActions(visits, store, users).reassignVisit(input);

  assert.equal(replayed.employeeId, "e-2");
  assert.equal((await visits.findById("v-1"))?.employeeId, "e-3");
});

test("reassignVisit can assign a team and keeps the first technician as responsible", async () => {
  const actions = createAdminActions(
    repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }),
    new InMemoryIdempotencyStore(),
    users,
  );

  const result = await actions.reassignVisit({ visitId: "v-1", employeeIds: ["e-3", "e-2"], operationId: "op-team", actorId: "sup-1" });

  assert.equal(result.employeeId, "e-3");
  assert.deepEqual(result.employeeIds, ["e-3", "e-2"]);
});

test("reassignVisit refuses unknown or inactive technicians", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }), new InMemoryIdempotencyStore(), users);
  await assert.rejects(actions.reassignVisit({ visitId: "v-1", employeeId: "ghost", operationId: "op-g", actorId: "sup-1" }), EmployeeNotFoundError);
  await assert.rejects(actions.reassignVisit({ visitId: "v-1", employeeIds: ["e-2", "e-9"], operationId: "op-i", actorId: "sup-1" }), EmployeeNotFoundError);
});

test("reassignVisit refuses a completed visit", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "completed" }), new InMemoryIdempotencyStore(), users);
  await assert.rejects(actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-c", actorId: "sup-1" }), ConflictError);
});

test("reassignVisit refuses an operation id used for another visit", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }), new InMemoryIdempotencyStore(), users);
  await actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-x", actorId: "sup-1" });
  await assert.rejects(actions.reassignVisit({ visitId: "v-2", employeeId: "e-2", operationId: "op-x", actorId: "sup-1" }), ConflictError);
});

test("reassignVisit re-reads and keeps the concurrent change when another write lands between read and save", async () => {
  const { RacingVisitRepository } = await import("../../../test-support/racing-visit-repository.js");
  const visits = new RacingVisitRepository();
  await visits.save({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned", scheduledFor: "2026-10-05T13:00:00.000Z" });
  visits.race(1, (visit) => ({ ...visit, scheduledFor: "2026-10-09T13:00:00.000Z" }));
  const actions = createAdminActions(visits, new InMemoryIdempotencyStore(), users);

  const result = await actions.reassignVisit({ visitId: "v-1", employeeIds: ["e-2", "e-3"], operationId: "op-race", actorId: "sup-1" });

  assert.deepEqual(result.employeeIds, ["e-2", "e-3"]);
  assert.equal(result.scheduledFor, "2026-10-09T13:00:00.000Z");
  assert.equal(visits.saveAttempts, 2);
});

test("reassignVisit gives up after three conflicting attempts", async () => {
  const { RacingVisitRepository } = await import("../../../test-support/racing-visit-repository.js");
  const { VisitChangedConcurrentlyError } = await import("../../../domain/visits/visit.js");
  const visits = new RacingVisitRepository();
  await visits.save({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" });
  visits.race(Number.POSITIVE_INFINITY);
  const idempotency = new InMemoryIdempotencyStore();
  const actions = createAdminActions(visits, idempotency, users);

  await assert.rejects(actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-stuck", actorId: "sup-1" }), VisitChangedConcurrentlyError);
  assert.equal(visits.saveAttempts, 3);
  assert.equal(await idempotency.find("op-stuck"), undefined);
});

test("an operation id cannot be reused for another action", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }), new InMemoryIdempotencyStore(), users);
  await actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-shared", actorId: "sup-1" });
  await assert.rejects(actions.resolveAlert({ alertId: "a-1", operationId: "op-shared", actorId: "sup-1" }), OperationIdReusedError);
});

test("an operation id cannot be replayed by another supervisor", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }), new InMemoryIdempotencyStore(), users);
  await actions.resolveAlert({ alertId: "a-1", operationId: "op-mine", actorId: "sup-1" });
  await assert.rejects(actions.resolveAlert({ alertId: "a-1", operationId: "op-mine", actorId: "sup-2" }), OperationIdReusedError);
});
