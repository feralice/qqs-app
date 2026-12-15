import { test } from "node:test";
import assert from "node:assert/strict";

import { authedCall, createTestApp, fixedClock, login } from "../test-support/http.js";

test("journey: schedule a team, reschedule, arrive, finish and review the history", async () => {
  const app = await createTestApp({ clock: fixedClock("2026-10-08T16:00:00.000Z") });
  const boss = await login(app, "supervisor");
  const tech = await login(app, "employee");
  const asBoss = (options: Parameters<typeof authedCall>[2]) => authedCall(app, boss, options);
  const asTech = (options: Parameters<typeof authedCall>[2]) => authedCall(app, tech, options);

  const created = await asBoss({
    method: "POST", url: "/visits",
    body: { id: "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14", clientId: "client-001", employeeIds: ["employee-001", "employee-002"], scheduledFor: "2026-10-05T13:00:00.000Z" },
  });
  assert.equal(created.statusCode, 201);
  assert.deepEqual(created._getJSONData().employeeIds, ["employee-001", "employee-002"]);

  const mine = await asTech({ method: "GET", url: "/visits" });
  assert.ok(mine._getJSONData().items.some((item: { id: string }) => item.id === "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14"));

  const noReason = await asTech({
    method: "POST", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14/reschedule",
    body: { operationId: "journey-op-1", scheduledFor: "2026-10-08T14:00:00.000Z", reason: "   " },
  });
  assert.equal(noReason.statusCode, 400);
  const moved = await asTech({
    method: "POST", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14/reschedule",
    body: { operationId: "journey-op-2", scheduledFor: "2026-10-08T14:00:00.000Z", reason: "Cliente em reunião" },
  });
  assert.equal(moved.statusCode, 200);
  assert.equal(moved._getJSONData().reschedules[0].from, "2026-10-05T13:00:00.000Z");

  const started = await asTech({
    method: "POST", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14/start",
    body: { operationId: "journey-start", arrivedAt: "2026-10-08T14:05:00.000Z", location: { latitude: -3.102, longitude: -60.0251 } },
  });
  assert.equal(started.statusCode, 200);
  assert.equal(started._getJSONData().status, "in_progress");

  const late = await asTech({
    method: "POST", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14/reschedule",
    body: { operationId: "journey-op-3", scheduledFor: "2026-10-09T14:00:00.000Z", reason: "Imprevisto" },
  });
  assert.equal(late.statusCode, 409);

  const finished = await asTech({
    method: "POST", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14/finish",
    body: { operationId: "journey-finish", finishedAt: "2026-10-08T15:20:00.000Z", description: "Limpeza preventiva da torre 1." },
  });
  assert.equal(finished.statusCode, 200);
  assert.equal(finished._getJSONData().status, "completed");

  const history = await asBoss({ method: "GET", url: "/admin/history?from=2026-10-01&to=2026-10-31" });
  assert.equal(history.statusCode, 200);
  assert.ok(history._getJSONData().items.some((item: { id: string }) => item.id === "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a14"));

  const csv = await asBoss({ method: "GET", url: "/admin/history.csv?from=2026-10-01&to=2026-10-31" });
  assert.equal(csv.statusCode, 200);
  assert.match(csv._getData(), /Gases da Amazônia/);
});

test("journey: a technician never reads or moves another technician's visit", async () => {
  const app = await createTestApp();
  const boss = await login(app, "supervisor");
  const tech = await login(app, "employee");
  await authedCall(app, boss, {
    method: "POST", url: "/visits",
    body: { id: "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a15", clientId: "client-001", employeeId: "employee-002", scheduledFor: "2026-10-05T13:00:00.000Z" },
  });

  const read = await authedCall(app, tech, { method: "GET", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a15" });
  const move = await authedCall(app, tech, {
    method: "POST", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a15/reschedule",
    body: { operationId: "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a15-op", scheduledFor: "2026-10-09T14:00:00.000Z", reason: "Teste" },
  });
  assert.equal(read.statusCode, 404);
  assert.equal(move.statusCode, 404);
});
