import { test } from "node:test";
import assert from "node:assert/strict";

import { InMemoryIdempotencyStore } from "../../../test-support/in-memory-idempotency-store.js";
import { ConflictError } from "../../../domain/common/errors.js";
import { EmployeeNotFoundError, VisitNotFoundError, type Visit } from "../../../domain/visits/visit.js";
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

  const result = await actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-2" });

  assert.equal(result.employeeId, "e-2");
});

test("resolveAlert is idempotent", async () => {
  const actions = createAdminActions(
    repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }),
    new InMemoryIdempotencyStore(),
    users,
  );

  assert.deepEqual(await actions.resolveAlert({ alertId: "a-1", operationId: "op-3" }), { alertId: "a-1", resolved: true });
  assert.deepEqual(await actions.resolveAlert({ alertId: "a-1", operationId: "op-3" }), { alertId: "a-1", resolved: true });
});

test("a repeated operation is not reapplied after a restart", async () => {
  const store = new InMemoryIdempotencyStore();
  const visits = repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" });
  const input = { visitId: "v-1", employeeId: "e-2", operationId: "op-4" };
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

  const result = await actions.reassignVisit({ visitId: "v-1", employeeIds: ["e-3", "e-2"], operationId: "op-team" });

  assert.equal(result.employeeId, "e-3");
  assert.deepEqual(result.employeeIds, ["e-3", "e-2"]);
});

test("reassignVisit refuses unknown or inactive technicians", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }), new InMemoryIdempotencyStore(), users);
  await assert.rejects(actions.reassignVisit({ visitId: "v-1", employeeId: "ghost", operationId: "op-g" }), EmployeeNotFoundError);
  await assert.rejects(actions.reassignVisit({ visitId: "v-1", employeeIds: ["e-2", "e-9"], operationId: "op-i" }), EmployeeNotFoundError);
});

test("reassignVisit refuses a completed visit", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "completed" }), new InMemoryIdempotencyStore(), users);
  await assert.rejects(actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-c" }), ConflictError);
});

test("reassignVisit refuses an operation id used for another visit", async () => {
  const actions = createAdminActions(repository({ id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" }), new InMemoryIdempotencyStore(), users);
  await actions.reassignVisit({ visitId: "v-1", employeeId: "e-2", operationId: "op-x" });
  await assert.rejects(actions.reassignVisit({ visitId: "v-2", employeeId: "e-2", operationId: "op-x" }), ConflictError);
});
