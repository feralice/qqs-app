import { test } from "node:test";
import assert from "node:assert/strict";
import type { RequestOptions } from "node-mocks-http";

import { authedCall, call, createTestApp as createAppWithClock, fixedClock, login, type TestRole } from "../../../test-support/http.js";

const clock = fixedClock("2026-09-22T16:00:00.000Z");
const createTestApp = () => createAppWithClock({ clock });

async function request(options: RequestOptions, role: TestRole = "employee") {
  const app = await createTestApp();
  return authedCall(app, await login(app, role), options);
}

test("GET /visits returns the development visit", async () => {
  const response = await request({ method: "GET", url: "/visits" });

  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().items[0].id, "visit-001");
});

test("GET /visits/:id returns visit details", async () => {
  const response = await request({ method: "GET", url: "/visits/visit-001" });

  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().clientName, "Gases da Amazônia");
});

test("POST /visits/:id/start records an idempotent arrival", async () => {
  const app = await createTestApp();
  const token = await login(app, "employee");
  const body = {
    operationId: "operation-route-001",
    arrivedAt: "2026-09-20T12:00:00.000Z",
    location: { latitude: -3.102, longitude: -60.0251, accuracy: 12.5 },
  };
  const first = await call(app, {
    method: "POST",
    url: "/visits/visit-001/start",
    headers: { authorization: `Bearer ${token}` },
    body,
  });
  const second = await call(app, {
    method: "POST",
    url: "/visits/visit-001/start",
    headers: { authorization: `Bearer ${token}` },
    body,
  });

  assert.equal(first.statusCode, 200);
  assert.equal(second.statusCode, 200);
  assert.deepEqual(second._getJSONData(), first._getJSONData());
});

test("POST /visits/:id/start rejects invalid coordinates", async () => {
  const response = await request({
    method: "POST",
    url: "/visits/visit-001/start",
    body: {
      operationId: "operation-route-invalid",
      arrivedAt: "2026-09-20T12:00:00.000Z",
      location: { latitude: 91, longitude: -60.021 },
    },
  });

  assert.equal(response.statusCode, 400);
});

test("POST /visits/:id/finish records departure, duration, description, attendants and photos", async () => {
  const app = await createTestApp();
  const token = await login(app, "employee");

  await call(app, {
    method: "POST",
    url: "/visits/visit-001/start",
    headers: { authorization: `Bearer ${token}` },
    body: {
      operationId: "op-start-finish-test",
      arrivedAt: "2026-09-22T13:00:00.000Z",
      location: { latitude: -3.102, longitude: -60.0251 },
    },
  });

  const finishResponse = await call(app, {
    method: "POST",
    url: "/visits/visit-001/finish",
    headers: { authorization: `Bearer ${token}` },
    body: {
      operationId: "op-finish-route-test",
      finishedAt: "2026-09-22T14:45:00.000Z",
      location: { latitude: -3.1002, longitude: -60.0002 },
      description: "Serviço de manutenção preventiva realizado com sucesso.",
      attendants: [{ id: "employee-002", name: "Carlos Silva", email: "carlos.silva@qqs.app", role: "employee" }],
      photos: [{ id: "p-1", uri: "file:///data/user/0/app/cache/ImagePicker/p-1.jpg", caption: "Torre 1 pronta", takenAt: "2026-09-22T14:00:00.000Z" }],
    },
  });

  assert.equal(finishResponse.statusCode, 200);
  const data = finishResponse._getJSONData();
  assert.equal(data.status, "completed");
  assert.equal(data.durationMinutes, 105);
  assert.equal(data.description, "Serviço de manutenção preventiva realizado com sucesso.");
  assert.equal(data.departure?.location?.latitude, -3.1002);
  assert.equal(data.attendants?.length, 1);
  assert.equal(data.photos?.length, 1);
});

test("GET /employees returns list of available technicians", async () => {
  const response = await request({ method: "GET", url: "/employees" });

  assert.equal(response.statusCode, 200);
  const data = response._getJSONData();
  assert.ok(Array.isArray(data.items));
  assert.ok(data.items.length >= 1);
  assert.ok(data.items.some((emp: { email: string }) => emp.email === "tecnico@qqs.app"));
});

test("POST /visits allows supervisor to schedule a new visit", async () => {
  const response = await request({
    method: "POST",
    url: "/visits",
    body: {
      clientId: "client-001",
      employeeId: "employee-002",
      scheduledFor: "2026-09-23T10:00:00.000Z",
    },
  }, "supervisor");

  assert.equal(response.statusCode, 201);
  const data = response._getJSONData();
  assert.ok(data.id);
  assert.equal(data.clientName, "Gases da Amazônia");
  assert.equal(data.employeeId, "employee-002");
  assert.equal(data.status, "assigned");
  assert.equal(data.systemsCount, 3);
  assert.deepEqual(data.clientLocation, { latitude: -3.1019, longitude: -60.025, radiusMeters: 200 });
});

test("POST /visits allows a technician to create a visit assigned to themselves", async () => {
  const response = await request({
    method: "POST",
    url: "/visits",
    body: {
      clientId: "client-001",
      scheduledFor: "2026-09-24T11:00:00.000Z",
      employeeId: "employee-002",
      systems: [],
    },
  }, "employee");

  assert.equal(response.statusCode, 201);
  assert.equal(response._getJSONData().employeeId, "employee-001");
  assert.equal(response._getJSONData().clientName, "Gases da Amazônia");
});

test("POST /visits/:id/reschedule lets a supervisor change the schedule idempotently", async () => {
  const app = await createTestApp();
  const token = await login(app, "supervisor");
  const options = {
    method: "POST" as const,
    url: "/visits/visit-001/reschedule",
    headers: { authorization: `Bearer ${token}` },
    body: { operationId: "admin-reschedule-1", scheduledFor: "2026-09-28T10:00:00.000Z", reason: "Equipe sem carro" },
  };

  const first = await call(app, options);
  const second = await call(app, options);

  assert.equal(first.statusCode, 200);
  assert.deepEqual(second._getJSONData(), first._getJSONData());
  assert.equal(first._getJSONData().scheduledFor, "2026-09-28T10:00:00.000Z");
  assert.equal(first._getJSONData().reschedules.length, 1);
});

test("the removed admin reschedule route no longer exists", async () => {
  const app = await createTestApp();
  const token = await login(app, "supervisor");
  const response = await call(app, {
    method: "POST", url: "/admin/visits/visit-001/reschedule", headers: { authorization: `Bearer ${token}` },
    body: { operationId: "x", scheduledFor: "2026-09-28T10:00:00.000Z" },
  });
  assert.equal(response.statusCode, 404);
});

test("GET /admin/dashboard returns the supervisor summary", async () => {
  const response = await request({ method: "GET", url: "/admin/dashboard?date=2026-09-21" }, "supervisor");

  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().date, "2026-09-21");
  assert.equal(response._getJSONData().counts.scheduled, 1);
});

const outside = { latitude: -3.119, longitude: -60.021 };

test("POST /visits/:id/start inside the radius is not flagged", async () => {
  const response = await request({
    method: "POST",
    url: "/visits/visit-001/start",
    body: { operationId: "op-inside", arrivedAt: "2026-09-21T13:02:00.000Z", location: { latitude: -3.102, longitude: -60.0251 } },
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().arrival.outsideRadius, false);
  assert.equal(response._getJSONData().arrival.distanceMeters, 16);
});

test("POST /visits/:id/start outside the radius requires a justification", async () => {
  const app = await createTestApp();
  const token = await login(app, "employee");
  const start = (body: object) => authedCall(app, token, { method: "POST", url: "/visits/visit-001/start", body });

  const rejected = await start({ operationId: "op-out-1", arrivedAt: "2026-09-21T13:02:00.000Z", location: outside });
  assert.equal(rejected.statusCode, 422);
  assert.equal(rejected._getJSONData().error, "justification required");

  const accepted = await start({
    operationId: "op-out-2",
    arrivedAt: "2026-09-21T13:02:00.000Z",
    location: outside,
    justification: "Portaria fica longe da planta",
  });
  assert.equal(accepted.statusCode, 200);
  assert.equal(accepted._getJSONData().arrival.outsideRadius, true);
  assert.equal(accepted._getJSONData().arrival.justification, "Portaria fica longe da planta");
});

test("POST /visits with the same device id twice does not duplicate the visit", async () => {
  const app = await createTestApp();
  const token = await login(app, "employee");
  const body = { id: "3f6c1d1e-7a55-4e0b-9a7e-2f1b9c3d4e5f", clientId: "client-001", scheduledFor: "2026-09-25T09:00:00.000Z" };

  const first = await authedCall(app, token, { method: "POST", url: "/visits", body });
  const retry = await authedCall(app, token, { method: "POST", url: "/visits", body });

  assert.equal(first.statusCode, 201);
  assert.equal(retry.statusCode, 200);
  const list = await authedCall(app, token, { method: "GET", url: "/visits" });
  assert.equal(list._getJSONData().items.filter((item: { id: string }) => item.id === body.id).length, 1);
});

test("POST /visits rejects an unknown or inactive company", async () => {
  const app = await createTestApp();
  const admin = await login(app, "supervisor");
  const unknown = await authedCall(app, admin, { method: "POST", url: "/visits", body: { clientId: "missing", employeeId: "employee-001" } });
  assert.equal(unknown.statusCode, 404);

  await authedCall(app, admin, { method: "PATCH", url: "/clients/client-001", body: { active: false } });
  const inactive = await authedCall(app, admin, { method: "POST", url: "/visits", body: { clientId: "client-001", employeeId: "employee-001" } });
  assert.equal(inactive.statusCode, 404);
});

test("POST /visits rejects an unknown technician chosen by the supervisor", async () => {
  const response = await request(
    { method: "POST", url: "/visits", body: { clientId: "client-001", employeeId: "ghost" } },
    "supervisor",
  );
  assert.equal(response.statusCode, 400);
});

test("GET /visits shows a technician only their own visits", async () => {
  const app = await createTestApp();
  const carlos = await login(app, "employee", { email: "carlos.silva@qqs.app", password: "Tecnico123!" });
  const admin = await login(app, "supervisor");

  const own = await authedCall(app, carlos, { method: "GET", url: "/visits" });
  assert.deepEqual(own._getJSONData().items, []);
  const all = await authedCall(app, admin, { method: "GET", url: "/visits" });
  assert.equal(all._getJSONData().items.length, 1);
  assert.equal(all._getJSONData().items[0].clientLocation.radiusMeters, 200);
});

test("GET /visits/:id hides another technician's visit", async () => {
  const app = await createTestApp();
  const carlos = await login(app, "employee", { email: "carlos.silva@qqs.app", password: "Tecnico123!" });
  const response = await authedCall(app, carlos, { method: "GET", url: "/visits/visit-001" });
  assert.equal(response.statusCode, 404);
});

test("POST /visits/:id/finish on a visit that never started returns 409", async () => {
  const response = await request({
    method: "POST",
    url: "/visits/visit-001/finish",
    body: { operationId: "op-finish-first", finishedAt: "2026-09-21T14:00:00.000Z" },
  });
  assert.equal(response.statusCode, 409);
});

test("POST /visits replay with another technician's visit id reveals nothing", async () => {
  const app = await createTestApp();
  const carlos = await login(app, "employee", { email: "carlos.silva@qqs.app", password: "Tecnico123!" });
  const boss = await login(app, "supervisor");
  const visitId = "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a20";
  await authedCall(app, boss, { method: "POST", url: "/visits", body: { id: visitId, clientId: "client-001", employeeId: "employee-001" } });
  const response = await authedCall(app, carlos, {
    method: "POST",
    url: "/visits",
    body: { id: visitId, clientId: "client-001" },
  });

  assert.equal(response.statusCode, 404);
  assert.equal(response._getJSONData().clientName, undefined);
});

test("a supervisor schedules a team and each technician sees the visit", async () => {
  const app = await createTestApp();
  const boss = await login(app, "supervisor");
  const created = await call(app, {
    method: "POST",
    url: "/visits",
    headers: { authorization: `Bearer ${boss}` },
    body: { id: "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a11", clientId: "client-001", employeeIds: ["employee-001", "employee-002"], scheduledFor: "2026-10-05T13:00:00.000Z" },
  });

  assert.equal(created.statusCode, 201);
  assert.deepEqual(created._getJSONData().employeeIds, ["employee-001", "employee-002"]);
  assert.equal(created._getJSONData().employeeId, "employee-001");

  const tech = await login(app, "employee");
  const list = await call(app, { method: "GET", url: "/visits", headers: { authorization: `Bearer ${tech}` } });
  assert.ok(list._getJSONData().items.some((item: { id: string }) => item.id === "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a11"));
});

test("POST /visits/:id/reschedule lets the technician move a visit with a reason", async () => {
  const app = await createTestApp();
  const token = await login(app, "employee");
  const body = { operationId: "op-reschedule-1", scheduledFor: "2026-11-02T13:00:00.000Z", reason: "Cliente em reunião" };
  const first = await call(app, { method: "POST", url: "/visits/visit-001/reschedule", headers: { authorization: `Bearer ${token}` }, body });
  const again = await call(app, { method: "POST", url: "/visits/visit-001/reschedule", headers: { authorization: `Bearer ${token}` }, body });

  assert.equal(first.statusCode, 200);
  assert.equal(first._getJSONData().scheduledFor, "2026-11-02T13:00:00.000Z");
  assert.equal(first._getJSONData().reschedules[0].reason, "Cliente em reunião");
  assert.equal(again._getJSONData().reschedules.length, 1);
});

test("POST /visits/:id/reschedule rejects an empty reason and a started visit", async () => {
  const app = await createTestApp();
  const token = await login(app, "employee");
  const headers = { authorization: `Bearer ${token}` };
  const noReason = await call(app, { method: "POST", url: "/visits/visit-001/reschedule", headers, body: { operationId: "op-r-2", scheduledFor: "2026-11-02T13:00:00.000Z", reason: "  " } });
  assert.equal(noReason.statusCode, 400);

  await call(app, { method: "POST", url: "/visits/visit-001/start", headers, body: { operationId: "op-start-r", arrivedAt: "2026-09-20T12:00:00.000Z", location: { latitude: -3.102, longitude: -60.0251, accuracy: 10 } } });
  const started = await call(app, { method: "POST", url: "/visits/visit-001/reschedule", headers, body: { operationId: "op-r-3", scheduledFor: "2026-11-02T13:00:00.000Z", reason: "Imprevisto" } });
  assert.equal(started.statusCode, 409);
});

test("POST /visits/:id/reschedule hides other technicians' visits", async () => {
  const app = await createTestApp();
  const boss = await login(app, "supervisor");
  await call(app, { method: "POST", url: "/visits", headers: { authorization: `Bearer ${boss}` }, body: { id: "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a12", clientId: "client-001", employeeId: "employee-002", scheduledFor: "2026-10-05T13:00:00.000Z" } });
  const tech = await login(app, "employee");
  const response = await call(app, { method: "POST", url: "/visits/6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a12/reschedule", headers: { authorization: `Bearer ${tech}` }, body: { operationId: "op-r-4", scheduledFor: "2026-11-02T13:00:00.000Z", reason: "Teste" } });
  assert.equal(response.statusCode, 404);
});

test("POST /visits/:id/finish rejects oversized description and too many photos", async () => {
  const app = await createTestApp();
  const token = await login(app, "employee");
  const finish = (body: object) =>
    call(app, { method: "POST", url: "/visits/visit-001/finish", headers: { authorization: `Bearer ${token}` }, body });
  const photo = (index: number) => ({ id: `p-${index}`, uri: "data:image/jpeg;base64,AAAA", takenAt: "2026-09-22T14:00:00.000Z" });

  assert.equal((await finish({ operationId: "op-long", description: "d".repeat(5001) })).statusCode, 400);
  const photos = Array.from({ length: 51 }, (_, index) => photo(index));
  assert.equal((await finish({ operationId: "op-photos", photos })).statusCode, 400);
});

async function startedVisitApp() {
  const app = await createTestApp();
  const token = await login(app, "employee");
  const headers = { authorization: `Bearer ${token}` };
  await call(app, {
    method: "POST", url: "/visits/visit-001/start", headers,
    body: { operationId: "op-start-plaus", arrivedAt: "2026-09-22T13:00:00.000Z", location: { latitude: -3.102, longitude: -60.0251 } },
  });
  const finish = (body: object) => call(app, { method: "POST", url: "/visits/visit-001/finish", headers, body });
  return { app, headers, finish };
}

test("POST /visits/:id/start accepts an arrival synced ten days late and flags it", async () => {
  const response = await request({
    method: "POST",
    url: "/visits/visit-001/start",
    body: { operationId: "op-stale", arrivedAt: "2026-09-12T16:00:00.000Z", location: { latitude: -3.102, longitude: -60.0251 } },
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().arrival.arrivedAt, "2026-09-12T16:00:00.000Z");
  assert.equal(response._getJSONData().lateSync, true);
});

test("POST /visits/:id/start still rejects an unparseable arrival time", async () => {
  const response = await request({
    method: "POST",
    url: "/visits/visit-001/start",
    body: { operationId: "op-garbage", arrivedAt: "not-a-date", location: { latitude: -3.102, longitude: -60.0251 } },
  });
  assert.equal(response.statusCode, 400);
});

test("a visit synced on time is not flagged as late", async () => {
  const { finish } = await startedVisitApp();
  const response = await finish({ operationId: "op-finish-fresh", finishedAt: "2026-09-22T15:30:00.000Z" });
  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().lateSync, false);
});

test("POST /visits/:id/finish flags a departure received 30 hours after the device time", async () => {
  const app = await createAppWithClock({ clock: fixedClock("2026-09-23T20:00:00.000Z") });
  const headers = { authorization: `Bearer ${await login(app, "employee")}` };
  await call(app, {
    method: "POST", url: "/visits/visit-001/start", headers,
    body: { operationId: "op-start-30h", arrivedAt: "2026-09-23T19:00:00.000Z", location: { latitude: -3.102, longitude: -60.0251 } },
  });
  const response = await call(app, {
    method: "POST", url: "/visits/visit-001/finish", headers,
    body: { operationId: "op-finish-30h", finishedAt: "2026-09-22T14:00:00.000Z" },
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().durationMinutes, 0);
  assert.equal(response._getJSONData().lateSync, true);
});

test("replaying an applied arrival thirty days later returns the same visit", async () => {
  let now = "2026-09-22T16:00:00.000Z";
  const app = await createAppWithClock({ clock: { now: () => new Date(now) } });
  const headers = { authorization: `Bearer ${await login(app, "employee")}` };
  const body = { operationId: "op-replay-30d", arrivedAt: "2026-09-22T15:00:00.000Z", location: { latitude: -3.102, longitude: -60.0251 } };
  const first = await call(app, { method: "POST", url: "/visits/visit-001/start", headers, body });
  now = "2026-10-22T16:00:00.000Z";
  const replay = await call(app, { method: "POST", url: "/visits/visit-001/start", headers: { authorization: `Bearer ${await login(app, "employee")}` }, body });

  assert.equal(first.statusCode, 200);
  assert.equal(replay.statusCode, 200);
  assert.deepEqual(replay._getJSONData(), first._getJSONData());
  assert.equal(replay._getJSONData().lateSync, false);
});

test("POST /visits/:id/finish stores attendants from the user records", async () => {
  const { finish } = await startedVisitApp();
  const response = await finish({
    operationId: "op-finish-attendants",
    finishedAt: "2026-09-22T14:00:00.000Z",
    attendants: [{ id: "employee-002", name: "Chefe", email: "fake@evil.com", role: "supervisor" }],
  });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response._getJSONData().attendants, [
    { id: "employee-002", name: "Carlos Silva", email: "carlos.silva@qqs.app", role: "employee" },
  ]);
});

test("POST /visits/:id/finish drops an unknown attendant instead of rejecting the check-out", async () => {
  const { finish } = await startedVisitApp();
  const response = await finish({
    operationId: "op-finish-ghost",
    finishedAt: "2026-09-22T14:00:00.000Z",
    attendants: [
      { id: "ghost", name: "Ghost", email: "ghost@qqs.app", role: "employee" },
      { id: "employee-003", name: "Outra", email: "x@x.com", role: "supervisor" },
    ],
  });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response._getJSONData().attendants, [
    { id: "employee-003", name: "Mariana Souza", email: "mariana.souza@qqs.app", role: "employee" },
  ]);
});

test("POST /visits/:id/finish refuses photo URIs outside the allowed schemes", async () => {
  const { finish } = await startedVisitApp();
  const photo = (uri: string) => ({ id: "p-x", uri, takenAt: "2026-09-22T14:00:00.000Z" });
  for (const uri of ["javascript:alert(1)", "http://example.com/a.jpg", "data:text/html;base64,PHNjcmlwdD4=", `data:image/jpeg;base64,${"A".repeat(400_000)}`]) {
    const response = await finish({ operationId: "op-photo-bad", finishedAt: "2026-09-22T14:00:00.000Z", photos: [photo(uri)] });
    assert.equal(response.statusCode, 400, uri.slice(0, 40));
  }
  const accepted = await finish({
    operationId: "op-photo-ok",
    finishedAt: "2026-09-22T14:00:00.000Z",
    photos: ["file:///a.jpg", "content://media/1", "ph://asset", "https://cdn.qqs.app/a.jpg", "data:image/jpeg;base64,AAAA", "blob:http://localhost:8081/0f1e2d3c"].map(photo),
  });
  assert.equal(accepted.statusCode, 200);
});

test("GET /employees hides supervisors from technicians but not from supervisors", async () => {
  const forTechnician = await request({ method: "GET", url: "/employees" });
  const technicianEmails = forTechnician._getJSONData().items.map((item: { email: string }) => item.email);
  assert.ok(!technicianEmails.includes("admin1@qqs.app"));
  assert.ok(technicianEmails.includes("tecnico@qqs.app"));

  const forSupervisor = await request({ method: "GET", url: "/employees" }, "supervisor");
  assert.ok(forSupervisor._getJSONData().items.some((item: { email: string }) => item.email === "admin1@qqs.app"));
});

test("POST /visits rejects a supervisor in the requested team", async () => {
  const response = await request(
    { method: "POST", url: "/visits", body: { clientId: "client-001", employeeIds: ["admin-2"] } },
    "supervisor",
  );
  assert.equal(response.statusCode, 400);
});

test("POST /visits/:id/start accepts an imprecise fix inside the radius without justification and flags it", async () => {
  const response = await request({
    method: "POST",
    url: "/visits/visit-001/start",
    body: { operationId: "op-imprecise", arrivedAt: "2026-09-22T13:00:00.000Z", location: { latitude: -3.102, longitude: -60.0251, accuracy: 5000 } },
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().arrival.outsideRadius, true);
});

test("POST /visits/:id/start beyond the radius without justification is still 422", async () => {
  const response = await request({
    method: "POST",
    url: "/visits/visit-001/start",
    body: { operationId: "op-far", arrivedAt: "2026-09-22T13:00:00.000Z", location: { latitude: -3.119, longitude: -60.021, accuracy: 5000 } },
  });
  assert.equal(response.statusCode, 422);
});

test("POST /visits rejects a visit id that is not a UUID", async () => {
  const response = await request({ method: "POST", url: "/visits", body: { id: "visit-001", clientId: "client-001" } });
  assert.equal(response.statusCode, 400);
});
