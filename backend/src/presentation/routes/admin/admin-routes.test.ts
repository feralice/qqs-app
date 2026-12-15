import { test } from "node:test";
import assert from "node:assert/strict";

import { authedCall, call, createTestApp, login } from "../../../test-support/http.js";

test("GET /admin/history.csv downloads the filtered history for a supervisor", async () => {
  const app = await createTestApp();
  const token = await login(app, "supervisor");

  const response = await authedCall(app, token, {
    method: "GET",
    url: "/admin/history.csv",
    query: { from: "2026-01-01", to: "2026-12-31" },
  });

  assert.equal(response.statusCode, 200);
  assert.match(String(response.getHeader("content-type")), /^text\/csv/);
  assert.match(String(response.getHeader("content-disposition")), /visitas_2026-01-01_2026-12-31\.csv/);
  const [header, firstRow] = String(response._getData()).replace("﻿", "").split("\r\n");
  assert.match(header, /^Agendada para;Empresa;Técnico;Status/);
  assert.match(firstRow, /Gases da Amazônia/);
});

test("GET /admin/history.csv is forbidden for technicians", async () => {
  const app = await createTestApp();

  const response = await authedCall(app, await login(app, "employee"), { method: "GET", url: "/admin/history.csv" });

  assert.equal(response.statusCode, 403);
});

test("GET /admin/history rejects a malformed date with field details", async () => {
  const app = await createTestApp();

  const response = await authedCall(app, await login(app, "supervisor"), {
    method: "GET",
    url: "/admin/history",
    query: { from: "05/10/2026" },
  });

  assert.equal(response.statusCode, 400);
  assert.equal(response._getJSONData().error, "invalid request query");
  assert.ok(response._getJSONData().details.fieldErrors.from);
});

test("GET /admin/history returns visits without internal fields", async () => {
  const app = await createTestApp();

  const response = await authedCall(app, await login(app, "supervisor"), {
    method: "GET",
    url: "/admin/history",
    query: { from: "2026-01-01", to: "2026-12-31" },
  });

  assert.equal(response.statusCode, 200);
  const [first] = response._getJSONData().items;
  assert.equal(first.clientName, "Gases da Amazônia");
  assert.equal("lastStartOperationId" in first, false);
});

test("unknown routes answer 404 in the API error format", async () => {
  const response = await call(await createTestApp(), { method: "GET", url: "/nope" });

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response._getJSONData(), { error: "route not found: GET /nope" });
});

test("protected routes require a token before validating input", async () => {
  const response = await call(await createTestApp(), { method: "POST", url: "/clients", body: {} });

  assert.equal(response.statusCode, 401);
});

test("POST /admin/visits/:id/reassign assigns a team and the history lists all of them", async () => {
  const app = await createTestApp();
  const token = await login(app, "supervisor");

  const response = await authedCall(app, token, {
    method: "POST",
    url: "/admin/visits/visit-001/reassign",
    body: { employeeIds: ["employee-002", "employee-001"], operationId: "op-reassign-team" },
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().employeeId, "employee-002");
  assert.deepEqual(response._getJSONData().employeeIds, ["employee-002", "employee-001"]);

  const csv = await authedCall(app, token, { method: "GET", url: "/admin/history.csv", query: { from: "2026-01-01", to: "2026-12-31" } });
  assert.match(String(csv._getData()), /Carlos Silva, Técnico Teste/);
});

test("POST /admin/visits/:id/reassign requires at least one technician", async () => {
  const app = await createTestApp();
  const response = await authedCall(app, await login(app, "supervisor"), {
    method: "POST",
    url: "/admin/visits/visit-001/reassign",
    body: { operationId: "op-reassign-empty" },
  });

  assert.equal(response.statusCode, 400);
});

test("GET /admin/history and history.csv reject a period longer than 366 days", async () => {
  const app = await createTestApp();
  const token = await login(app, "supervisor");
  const query = { from: "2026-01-01", to: "2027-02-05" };

  assert.equal((await authedCall(app, token, { method: "GET", url: "/admin/history", query })).statusCode, 400);
  assert.equal((await authedCall(app, token, { method: "GET", url: "/admin/history.csv", query })).statusCode, 400);
});
