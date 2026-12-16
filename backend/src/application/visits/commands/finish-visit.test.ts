import { test } from "node:test";
import assert from "node:assert/strict";

import { finishVisit, type FinishVisitRepository } from "./finish-visit.js";
import { InMemoryVisitRepository } from "../../../test-support/in-memory-visit-repository.js";
import { VisitChangedConcurrentlyError, VisitNotInProgressError, type Visit } from "../../../domain/visits/visit.js";
import { RacingVisitRepository } from "../../../test-support/racing-visit-repository.js";
import type { User } from "../../../domain/auth/user.js";
import { InvalidDepartureDataError } from "../../../domain/visits/visit.js";

const now = new Date("2026-09-22T16:00:00.000Z");
const people: User[] = [
  { id: "emp-1", name: "Ana", email: "ana@qqs.com", passwordHash: "x", role: "employee", active: true },
  { id: "emp-2", name: "Marcos Lima", email: "marcos@qqs.com", passwordHash: "x", role: "employee", active: true },
  { id: "emp-gone", name: "Ex", email: "ex@qqs.com", passwordHash: "x", role: "employee", active: false },
];
const users = { findById: async (id: string) => people.find((user) => user.id === id) };
const deps = (visits: FinishVisitRepository) => ({ visits, users });

test("finishVisit records departure location, duration, description, attendants and photos", async () => {
  const repository = new InMemoryVisitRepository();
  const initialVisit: Visit = {
    id: "visit-001",
    clientId: "client-001",
    employeeId: "emp-1",
    status: "in_progress",
    scheduledFor: "2026-09-22T13:00:00.000Z",
    arrivedAt: "2026-09-22T13:00:00.000Z",
    arrivalLocation: { latitude: -3.1, longitude: -60.0 },
    lastStartOperationId: "op-start-1",
  };
  await repository.save(initialVisit);

  const updated = await finishVisit(deps(repository), {
    visitId: "visit-001",
    clientId: "client-001",
    employeeId: "emp-1",
    now,
    operationId: "op-finish-1",
    finishedAt: "2026-09-22T14:30:00.000Z",
    location: { latitude: -3.1005, longitude: -60.0005, accuracy: 5 },
    description: "Revisão e limpeza dos sistemas finalizada com sucesso.",
    attendants: [{ id: "emp-2", name: "Marcos", email: "marcos@qqs.com", role: "employee" }],
    photos: [{ id: "p1", uri: "file://photo1.jpg", caption: "Antes", takenAt: "2026-09-22T13:15:00.000Z" }],
  });

  assert.equal(updated.status, "completed");
  assert.equal(updated.finishedAt, "2026-09-22T14:30:00.000Z");
  assert.equal(updated.durationMinutes, 90);
  assert.equal(updated.departureLocation?.latitude, -3.1005);
  assert.equal(updated.description, "Revisão e limpeza dos sistemas finalizada com sucesso.");
  assert.equal(updated.attendants?.length, 1);
  assert.equal(updated.photos?.length, 1);
});

test("finishVisit is idempotent for the same operation", async () => {
  const repository = new InMemoryVisitRepository();
  await repository.save({
    id: "visit-002",
    clientId: "client-001",
    employeeId: "emp-1",
    status: "in_progress",
    arrivedAt: "2026-09-22T13:00:00.000Z",
  });
  const input = {
    visitId: "visit-002",
    clientId: "client-001",
    employeeId: "emp-1",
    now,
    operationId: "op-finish-same",
    finishedAt: "2026-09-22T14:00:00.000Z",
  };

  const first = await finishVisit(deps(repository), input);
  const retry = await finishVisit(deps(repository), { ...input, finishedAt: "2026-09-22T15:30:00.000Z" });

  assert.deepEqual(retry, first);
  assert.equal((await repository.findById("visit-002"))?.finishedAt, "2026-09-22T14:00:00.000Z");
});

test("finishVisit refuses a visit that has not started", async () => {
  const repository = new InMemoryVisitRepository();
  await repository.save({ id: "visit-003", clientId: "client-001", employeeId: "emp-1", status: "assigned" });

  await assert.rejects(
    finishVisit(deps(repository), {
      visitId: "visit-003",
      clientId: "client-001",
      employeeId: "emp-1",
      now,
      operationId: "op-finish-early",
      finishedAt: "2026-09-22T14:00:00.000Z",
    }),
    /visit not in progress/,
  );
});

test("two concurrent requests with the same operation id both return the single applied visit", async () => {
  const repository = new InMemoryVisitRepository();
  await repository.save({ id: "visit-004", clientId: "client-001", employeeId: "emp-1", status: "in_progress", arrivedAt: "2026-09-22T13:00:00.000Z" });
  const input = {
    visitId: "visit-004",
    clientId: "client-001",
    employeeId: "emp-1",
    now,
    operationId: "op-finish-race",
    finishedAt: "2026-09-22T14:00:00.000Z",
  };

  const [first, second] = await Promise.all([finishVisit(deps(repository), input), finishVisit(deps(repository), input)]);

  assert.deepEqual(second, first);
  assert.equal(first.version, 2);
  assert.deepEqual(await finishVisit(deps(repository), input), first);
});

const racingInput = {
  visitId: "visit-005",
  clientId: "client-001",
  employeeId: "emp-1",
  now,
  operationId: "op-finish-retry",
  finishedAt: "2026-09-22T14:00:00.000Z",
};

async function racingRepository() {
  const repository = new RacingVisitRepository();
  await repository.save({ id: "visit-005", clientId: "client-001", employeeId: "emp-1", status: "in_progress", arrivedAt: "2026-09-22T13:00:00.000Z" });
  return repository;
}

test("finishVisit re-reads and succeeds when another write lands between read and save", async () => {
  const repository = (await racingRepository()).race(1, (visit) => ({ ...visit, description: "nota do supervisor" }));

  const visit = await finishVisit(deps(repository), racingInput);

  assert.equal(visit.status, "completed");
  assert.equal(visit.description, "nota do supervisor");
  assert.equal(repository.saveAttempts, 2);
});

test("finishVisit returns the applied visit when the concurrent write was the same operation", async () => {
  const repository = (await racingRepository()).race(1, (visit) => ({
    ...visit, status: "completed", finishedAt: "2026-09-22T13:50:00.000Z", lastFinishOperationId: racingInput.operationId,
  }));

  const visit = await finishVisit(deps(repository), racingInput);

  assert.equal(visit.finishedAt, "2026-09-22T13:50:00.000Z");
  assert.equal(repository.saveAttempts, 1);
});

test("finishVisit fails with the domain error when the concurrent write finished the visit with another operation", async () => {
  const repository = (await racingRepository()).race(1, (visit) => ({ ...visit, status: "completed", lastFinishOperationId: "op-other" }));

  await assert.rejects(finishVisit(deps(repository), racingInput), VisitNotInProgressError);
});

test("finishVisit gives up after three conflicting attempts", async () => {
  const repository = (await racingRepository()).race(Number.POSITIVE_INFINITY);

  await assert.rejects(finishVisit(deps(repository), racingInput), VisitChangedConcurrentlyError);
  assert.equal(repository.saveAttempts, 3);
});

async function startedVisit(id = "visit-010") {
  const repository = new InMemoryVisitRepository();
  await repository.save({ id, clientId: "client-001", employeeId: "emp-1", status: "in_progress", arrivedAt: "2026-09-22T13:00:00.000Z" });
  return repository;
}

const finishInput = {
  visitId: "visit-010",
  clientId: "client-001",
  employeeId: "emp-1",
  operationId: "op-finish-check",
  finishedAt: "2026-09-22T14:00:00.000Z",
  now,
};
const day = 24 * 60 * 60_000;

test("finishVisit keeps a departure queued offline for weeks and records when the server received it", async () => {
  const receivedAt = new Date(Date.parse(finishInput.finishedAt) + 30 * day);
  const visit = await finishVisit(deps(await startedVisit()), { ...finishInput, now: receivedAt });
  assert.equal(visit.status, "completed");
  assert.equal(visit.finishedAt, finishInput.finishedAt);
  assert.equal(visit.durationMinutes, 60);
  assert.equal(visit.finishReceivedAt, receivedAt.toISOString());
});

test("finishVisit still refuses an unparseable departure time", async () => {
  await assert.rejects(
    finishVisit(deps(await startedVisit()), { ...finishInput, finishedAt: "not-a-date" }),
    InvalidDepartureDataError,
  );
});

test("finishVisit accepts a departure from a device clock running ahead and computes duration from the server time", async () => {
  const serverNow = new Date("2026-09-22T13:45:00.000Z");
  const visit = await finishVisit(deps(await startedVisit()), { ...finishInput, finishedAt: "2026-09-22T16:00:00.000Z", now: serverNow });
  assert.equal(visit.status, "completed");
  assert.equal(visit.finishedAt, serverNow.toISOString());
  assert.equal(visit.leftAt, serverNow.toISOString());
  assert.equal(visit.durationMinutes, 45);
});

test("finishVisit keeps a departure stamped before the arrival with zero duration", async () => {
  const visit = await finishVisit(deps(await startedVisit()), { ...finishInput, finishedAt: "2026-09-22T12:59:00.000Z" });
  assert.equal(visit.status, "completed");
  assert.equal(visit.finishedAt, "2026-09-22T12:59:00.000Z");
  assert.equal(visit.durationMinutes, 0);
});

test("finishVisit refuses an impossible departure location", async () => {
  await assert.rejects(
    finishVisit(deps(await startedVisit()), { ...finishInput, location: { latitude: 9999, longitude: -60 } }),
    InvalidDepartureDataError,
  );
});

test("finishVisit records attendants as they are stored, not as the device describes them", async () => {
  const visit = await finishVisit(deps(await startedVisit()), {
    ...finishInput,
    attendants: [{ id: "emp-2", name: "Chefe", email: "fake@evil.com", role: "supervisor" }],
  });
  assert.deepEqual(visit.attendants, [{ id: "emp-2", name: "Marcos Lima", email: "marcos@qqs.com", role: "employee" }]);
});

test("finishVisit drops unknown or inactive attendants and keeps the valid ones", async () => {
  const visit = await finishVisit(deps(await startedVisit()), {
    ...finishInput,
    attendants: [
      { id: "ghost", name: "x", email: "x@x.com", role: "employee" },
      { id: "emp-gone", name: "Ex", email: "ex@qqs.com", role: "employee" },
      { id: "emp-2", name: "Marcos", email: "marcos@qqs.com", role: "supervisor" },
    ],
  });
  assert.equal(visit.status, "completed");
  assert.deepEqual(visit.attendants, [{ id: "emp-2", name: "Marcos Lima", email: "marcos@qqs.com", role: "employee" }]);
});

test("a retry of an applied departure thirty days later returns the stored visit unchanged", async () => {
  const repository = await startedVisit();
  const first = await finishVisit(deps(repository), finishInput);

  const retry = await finishVisit(deps(repository), { ...finishInput, now: new Date(Date.parse(finishInput.finishedAt) + 30 * day) });
  assert.deepEqual(retry, first);
});
