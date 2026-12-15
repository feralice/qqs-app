import { test } from "node:test";
import assert from "node:assert/strict";
import { call, createTestApp } from "../../../test-support/http.js";


test("POST /auth/register no longer exists", async () => {
  const response = await call(await createTestApp(), {
    method: "POST",
    url: "/auth/register",
    body: { name: "Novo Técnico", email: "novo-tecnico@qqs.app", password: "senha123" },
  });

  assert.equal(response.statusCode, 404);
});

test("POST /auth/login returns tokens for a valid technician login", async () => {
  const response = await call(await createTestApp(), {
    method: "POST",
    url: "/auth/login",
    body: { email: "tecnico@qqs.app", password: "Tecnico123!" },
  });

  assert.equal(response.statusCode, 200);
  const body = response._getJSONData();
  assert.equal(body.user.role, "employee");
  assert.ok(body.accessToken);
  assert.ok(body.refreshToken);
});

test("POST /auth/login rejects a wrong password", async () => {
  const response = await call(await createTestApp(), {
    method: "POST",
    url: "/auth/login",
    body: { email: "tecnico@qqs.app", password: "senha-errada" },
  });

  assert.equal(response.statusCode, 401);
});

test("POST /auth/refresh issues a new access token from a valid refresh token", async () => {
  const app = await createTestApp();
  const login = await call(app, {
    method: "POST",
    url: "/auth/login",
    body: { email: "admin1@qqs.app", password: "Admin123!" },
  });

  const refreshResponse = await call(app, {
    method: "POST",
    url: "/auth/refresh",
    body: { refreshToken: login._getJSONData().refreshToken },
  });

  assert.equal(refreshResponse.statusCode, 200);
  assert.ok(refreshResponse._getJSONData().accessToken);
});

test("POST /auth/logout revokes the refresh token", async () => {
  const app = await createTestApp();
  const login = await call(app, {
    method: "POST",
    url: "/auth/login",
    body: { email: "admin1@qqs.app", password: "Admin123!" },
  });
  const refreshToken = login._getJSONData().refreshToken;

  const logoutResponse = await call(app, {
    method: "POST",
    url: "/auth/logout",
    body: { refreshToken },
  });
  assert.equal(logoutResponse.statusCode, 204);

  const refreshAfterLogout = await call(app, {
    method: "POST",
    url: "/auth/refresh",
    body: { refreshToken },
  });
  assert.equal(refreshAfterLogout.statusCode, 401);
});

test("GET /visits without a token is rejected", async () => {
  const response = await call(await createTestApp(), { method: "GET", url: "/visits" });
  assert.equal(response.statusCode, 401);
});

test("POST /visits allows an authenticated technician to create their own visit", async () => {
  const app = await createTestApp();
  const login = await call(app, {
    method: "POST",
    url: "/auth/login",
    body: { email: "tecnico@qqs.app", password: "Tecnico123!" },
  });

  const response = await call(app, {
    method: "POST",
    url: "/visits",
    headers: { authorization: `Bearer ${login._getJSONData().accessToken}` },
    body: { id: "6f0c2f6e-3f55-4b1e-9d57-0b6a1f6d2a13", clientId: "client-001" },
  });

  assert.equal(response.statusCode, 201);
  assert.equal(response._getJSONData().employeeId, "employee-001");
});

test("POST /auth/login answers 429 with Retry-After after repeated failures from one IP", async () => {
  const app = await createTestApp();
  const attempt = () =>
    call(app, {
      method: "POST",
      url: "/auth/login",
      ip: "7.7.7.7",
      body: { email: "tecnico@qqs.app", password: "wrong-password" },
    });
  for (let i = 0; i < 5; i++) assert.equal((await attempt()).statusCode, 401);

  const blocked = await attempt();
  assert.equal(blocked.statusCode, 429);
  assert.ok(Number(blocked.getHeader("retry-after")) > 0);

  const otherIp = await call(app, {
    method: "POST",
    url: "/auth/login",
    ip: "8.8.8.8",
    body: { email: "tecnico@qqs.app", password: "Tecnico123!" },
  });
  assert.equal(otherIp.statusCode, 200);
});
