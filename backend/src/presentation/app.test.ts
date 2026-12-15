import { test } from "node:test";
import assert from "node:assert/strict";

import { call, createTestApp } from "../test-support/http.js";
import { createApp } from "./app.js";
import { createTestDatabase } from "../infrastructure/db/test-database.js";
import { createLogger } from "../infrastructure/logging/logger.js";
import { errorHandler } from "./http/error-handler.js";
import { createRequest, createResponse } from "node-mocks-http";

test("responses carry helmet security headers", async () => {
  const app = await createTestApp();
  const response = await call(app, { method: "GET", url: "/health" });
  assert.equal(response.getHeader("x-content-type-options"), "nosniff");
});

test("upgrade-insecure-requests is only sent in production so plain-HTTP docs work on a LAN in development", async () => {
  const csp = async (production: boolean) => {
    const db = await createTestDatabase();
    const app = createApp({ db, jwtSecret: "test-secret", production, logger: createLogger("silent") });
    return String((await call(app, { method: "GET", url: "/health" })).getHeader("content-security-policy"));
  };
  assert.match(await csp(true), /upgrade-insecure-requests/);
  const development = await csp(false);
  assert.match(development, /default-src 'self'/);
  assert.doesNotMatch(development, /upgrade-insecure-requests/);
});

test("an unlisted origin gets no CORS grant and private network access is never allowed", async () => {
  const app = await createTestApp();
  const response = await call(app, { method: "GET", url: "/health", headers: { origin: "https://evil.example" } });
  assert.equal(response.getHeader("access-control-allow-origin"), undefined);
  assert.equal(response.getHeader("access-control-allow-private-network"), undefined);
});

test("docs can be hidden", async () => {
  const db = await createTestDatabase();
  const app = createApp({ db, jwtSecret: "test-secret", exposeApiDocs: false, logger: createLogger("silent") });
  assert.equal((await call(app, { method: "GET", url: "/openapi.json" })).statusCode, 404);
  const visible = await createTestApp();
  assert.equal((await call(visible, { method: "GET", url: "/openapi.json" })).statusCode, 200);
});

test("the error handler answers 413 for an oversized body instead of 500", () => {
  const response = createResponse();
  const error = Object.assign(new Error("request entity too large"), {
    status: 413,
    expose: true,
    type: "entity.too.large",
  });
  errorHandler(createLogger("silent"))(error, createRequest(), response, () => undefined);
  assert.equal(response.statusCode, 413);
  assert.deepEqual(response._getJSONData(), { error: "payload too large" });
});
