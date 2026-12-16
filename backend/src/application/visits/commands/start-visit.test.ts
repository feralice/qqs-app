import { test } from "node:test";
import assert from "node:assert/strict";

import { InvalidArrivalDataError, type Visit } from "../../../domain/visits/visit.js";
import { startVisit, type StartVisitInput } from "./start-visit.js";
import type { VisitRepository } from "../ports.js";

function repositoryWith(visit?: Visit): VisitRepository {
  let saved = visit;
  return {
    findById: async () => saved,
    findByStartOperationId: async (operationId) =>
      saved?.lastStartOperationId === operationId ? saved : undefined,
    findByFinishOperationId: async () => undefined,
    save: async (nextVisit) => {
      saved = nextVisit;
      return nextVisit;
    },
    list: async () => (saved ? [saved] : []),
  };
}

const clientLocation = { latitude: -3.1019, longitude: -60.025, radiusMeters: 200 };
const insideRadius = { latitude: -3.102, longitude: -60.0251, accuracy: 8 };
const outsideRadius = { latitude: -3.119, longitude: -60.021, accuracy: 12.5 };

const base: StartVisitInput = {
  visitId: "visit-1",
  clientId: "client-1",
  employeeId: "employee-1",
  operationId: "operation-1",
  arrivedAt: "2026-09-20T12:00:00.000Z",
  clientLocation,
  now: new Date("2026-09-20T12:30:00.000Z"),
};

test("startVisit inside the radius records arrival, distance and no flag", async () => {
  const visit = await startVisit(repositoryWith(), { ...base, location: insideRadius });

  assert.deepEqual(visit, {
    id: "visit-1",
    clientId: "client-1",
    employeeId: "employee-1",
    status: "in_progress",
    arrivedAt: "2026-09-20T12:00:00.000Z",
    arrivalLocation: insideRadius,
    arrivalDistanceMeters: 16,
    outsideRadius: false,
    arrivalJustification: undefined,
    arrivalReceivedAt: "2026-09-20T12:30:00.000Z",
    lastStartOperationId: "operation-1",
  });
});

test("startVisit is idempotent for the same operation", async () => {
  const repository = repositoryWith();
  const input = { ...base, location: insideRadius };

  const first = await startVisit(repository, input);
  const second = await startVisit(repository, input);

  assert.deepEqual(second, first);
});

test("startVisit outside the radius without justification is rejected", async () => {
  await assert.rejects(startVisit(repositoryWith(), { ...base, location: outsideRadius }), /justification required/);
});

test("startVisit outside the radius with justification is flagged", async () => {
  const visit = await startVisit(repositoryWith(), {
    ...base,
    location: outsideRadius,
    justification: "  Portaria fica a 2 km da planta  ",
  });

  assert.equal(visit.outsideRadius, true);
  assert.equal(visit.arrivalDistanceMeters, 1953);
  assert.equal(visit.arrivalJustification, "Portaria fica a 2 km da planta");
});

test("startVisit without GPS requires justification and is flagged without distance", async () => {
  await assert.rejects(startVisit(repositoryWith(), base), /justification required/);

  const visit = await startVisit(repositoryWith(), { ...base, justification: "GPS sem sinal" });
  assert.equal(visit.outsideRadius, true);
  assert.equal(visit.arrivalDistanceMeters, undefined);
  assert.equal(visit.arrivalLocation, undefined);
});

test("startVisit treats a whitespace-only justification as missing", async () => {
  await assert.rejects(
    startVisit(repositoryWith(), { ...base, location: outsideRadius, justification: "   " }),
    /justification required/,
  );
});

test("startVisit at exactly the radius counts as inside", async () => {
  const visit = await startVisit(repositoryWith(), {
    ...base,
    clientLocation: { ...clientLocation, radiusMeters: 16 },
    location: insideRadius,
  });
  assert.equal(visit.outsideRadius, false);
});

test("startVisit rejects invalid arrival data", async () => {
  await assert.rejects(
    () =>
      startVisit(repositoryWith(), {
        ...base,
        arrivedAt: "not-a-date",
        location: { latitude: 91, longitude: -60.021, accuracy: -1 },
      }),
    /invalid arrival data/,
  );
});

test("startVisit refuses to reopen a completed visit", async () => {
  const completed: Visit = { id: "visit-1", clientId: "client-1", employeeId: "employee-1", status: "completed" };
  await assert.rejects(
    startVisit(repositoryWith(completed), { ...base, operationId: "late-replay", location: insideRadius }),
    /visit already finished/,
  );
});

test("an arrival operation id already used by another visit is refused", async () => {
  const { OperationIdReusedError } = await import("../../../domain/common/errors.js");
  const repository = repositoryWith({ id: "visit-other", clientId: "client-1", employeeId: "employee-1", status: "in_progress", lastStartOperationId: base.operationId });
  await assert.rejects(startVisit(repository, base), OperationIdReusedError);
});

test("two concurrent requests with the same operation id both return the single applied visit", async () => {
  const { InMemoryVisitRepository } = await import("../../../test-support/in-memory-visit-repository.js");
  const repository = new InMemoryVisitRepository();
  await repository.save({ id: "visit-1", clientId: "client-1", employeeId: "employee-1", status: "assigned" });
  const input = { ...base, location: insideRadius };

  const [first, second] = await Promise.all([startVisit(repository, input), startVisit(repository, input)]);

  assert.deepEqual(second, first);
  assert.equal(first.version, 2);
  assert.deepEqual(await startVisit(repository, input), first);
});

test("startVisit re-reads and succeeds when another write lands between read and save", async () => {
  const { RacingVisitRepository } = await import("../../../test-support/racing-visit-repository.js");
  const repository = new RacingVisitRepository();
  await repository.save({ id: "visit-1", clientId: "client-1", employeeId: "employee-1", status: "assigned", scheduledFor: "2026-09-20T11:00:00.000Z" });
  repository.race(1, (visit) => ({ ...visit, scheduledFor: "2026-09-20T11:30:00.000Z" }));

  const visit = await startVisit(repository, { ...base, location: insideRadius });

  assert.equal(visit.status, "in_progress");
  assert.equal(visit.scheduledFor, "2026-09-20T11:30:00.000Z");
  assert.equal(repository.saveAttempts, 2);
});

test("startVisit gives up after three conflicting attempts", async () => {
  const { RacingVisitRepository } = await import("../../../test-support/racing-visit-repository.js");
  const { VisitChangedConcurrentlyError } = await import("../../../domain/visits/visit.js");
  const repository = new RacingVisitRepository();
  await repository.save({ id: "visit-1", clientId: "client-1", employeeId: "employee-1", status: "assigned" });
  repository.race(Number.POSITIVE_INFINITY);

  await assert.rejects(startVisit(repository, { ...base, location: insideRadius }), VisitChangedConcurrentlyError);
  assert.equal(repository.saveAttempts, 3);
});

test("startVisit accepts an arrival queued offline for almost a week", async () => {
  const visit = await startVisit(repositoryWith(), {
    ...base,
    location: insideRadius,
    now: new Date(Date.parse(base.arrivedAt) + 7 * 24 * 60 * 60_000 - 60_000),
  });
  assert.equal(visit.status, "in_progress");
});

test("startVisit keeps an arrival synced ten days late and records when the server received it", async () => {
  const tenDaysLater = new Date(Date.parse(base.arrivedAt) + 10 * 24 * 60 * 60_000);
  const visit = await startVisit(repositoryWith(), { ...base, location: insideRadius, now: tenDaysLater });
  assert.equal(visit.status, "in_progress");
  assert.equal(visit.arrivedAt, base.arrivedAt);
  assert.equal(visit.arrivalReceivedAt, tenDaysLater.toISOString());
});

test("startVisit still refuses an unparseable arrival time", async () => {
  await assert.rejects(startVisit(repositoryWith(), { ...base, arrivedAt: "not-a-date" }), InvalidArrivalDataError);
});

test("startVisit accepts an arrival from a device clock two hours ahead and stores the server time", async () => {
  const twoHoursEarlier = new Date(Date.parse(base.arrivedAt) - 2 * 60 * 60_000);
  const visit = await startVisit(repositoryWith(), { ...base, location: insideRadius, now: twoHoursEarlier });
  assert.equal(visit.status, "in_progress");
  assert.equal(visit.arrivedAt, twoHoursEarlier.toISOString());
});

test("a retry of an applied arrival thirty days later returns the stored visit unchanged", async () => {
  const repository = repositoryWith();
  const first = await startVisit(repository, { ...base, location: insideRadius });

  const retry = await startVisit(repository, {
    ...base,
    location: insideRadius,
    now: new Date(Date.parse(base.arrivedAt) + 30 * 24 * 60 * 60_000),
  });
  assert.deepEqual(retry, first);
});

test("startVisit flags an imprecise fix inside the radius without demanding a justification", async () => {
  const imprecise = { latitude: -3.1019, longitude: -60.025, accuracy: 5000 };
  const tightRadius = { ...clientLocation, radiusMeters: 100 };

  const visit = await startVisit(repositoryWith(), { ...base, clientLocation: tightRadius, location: imprecise });
  assert.equal(visit.status, "in_progress");
  assert.equal(visit.outsideRadius, true);
  assert.equal(visit.arrivalDistanceMeters, 0);
  assert.equal(visit.arrivalJustification, undefined);

  const justified = await startVisit(repositoryWith(), {
    ...base, clientLocation: tightRadius, location: imprecise, justification: "GPS impreciso no galpão",
  });
  assert.equal(justified.arrivalJustification, "GPS impreciso no galpão");
});

test("startVisit still demands a justification when an imprecise fix is also beyond the radius", async () => {
  await assert.rejects(
    startVisit(repositoryWith(), { ...base, location: { ...outsideRadius, accuracy: 5000 } }),
    /justification required/,
  );
});
