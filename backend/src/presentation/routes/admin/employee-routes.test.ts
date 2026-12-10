import assert from "node:assert/strict";
import { test } from "node:test";

import { authedCall, call, createTestApp, login } from "../../../test-support/http.js";

test("supervisors create and deactivate technicians without exposing credentials", async () => {
  const app = await createTestApp();
  const supervisor = await login(app, "supervisor");
  const employee = await login(app);
  const body = { name: "Técnico de teste", email: "gestao-tecnico@example.test", password: "senha-teste" };

  const forbidden = await authedCall(app, employee, { method: "POST", url: "/admin/employees", body });
  assert.equal(forbidden.statusCode, 403);
  const created = await authedCall(app, supervisor, { method: "POST", url: "/admin/employees", body });
  assert.equal(created.statusCode, 201);
  const technician = created._getJSONData();
  assert.deepEqual(technician, { id: technician.id, name: body.name, email: body.email, role: "employee" });

  const changed = await authedCall(app, supervisor, {
    method: "PATCH", url: `/admin/employees/${technician.id}`, body: { name: "Técnico atualizado", email: body.email },
  });
  assert.equal(changed.statusCode, 200);
  assert.equal(changed._getJSONData().name, "Técnico atualizado");

  const duplicate = await authedCall(app, supervisor, { method: "POST", url: "/admin/employees", body });
  assert.equal(duplicate.statusCode, 409);
  const technicianToken = await login(app, "employee", body);
  assert.ok(technicianToken);
  const url = `/admin/employees/${technician.id}`;
  const list = await authedCall(app, supervisor, { method: "GET", url: "/admin/employees" });
  assert.ok(list._getJSONData().items.some(({ id }: { id: string }) => id === technician.id));
  const removed = await authedCall(app, supervisor, { method: "DELETE", url });
  assert.equal(removed.statusCode, 204);
  const retry = await authedCall(app, supervisor, { method: "DELETE", url });
  assert.equal(retry.statusCode, 204);
  const oldSession = await authedCall(app, technicianToken, { method: "GET", url: "/visits" });
  assert.equal(oldSession.statusCode, 401);
  const rejected = await call(app, { method: "POST", url: "/auth/login", body });
  assert.equal(rejected.statusCode, 401);
  const after = await authedCall(app, supervisor, { method: "GET", url: "/employees" });
  assert.equal(after._getJSONData().items.some(({ id }: { id: string }) => id === technician.id), false);
  const supervisorId = JSON.parse(Buffer.from(supervisor.split(".")[1], "base64url").toString()).sub;
  const protectedAccount = await authedCall(app, supervisor, { method: "DELETE", url: `/admin/employees/${supervisorId}` });
  assert.equal(protectedAccount.statusCode, 404);
});
