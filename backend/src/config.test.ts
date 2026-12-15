import { test } from "node:test";
import assert from "node:assert/strict";

import { loadServerConfig } from "./config.js";

const SECRET = "k3Jx9Qm2Vb7Lp4Zr8Tn1Wc6Yd5Hs0FgX";

test("local development without DATABASE_URL seeds test accounts", () => {
  const config = loadServerConfig({});
  assert.equal(config.seedDevelopmentData, true);
  assert.equal(config.databaseUrl, undefined);
});

test("a real Postgres is never seeded unless SEED_DEV_DATA=true", () => {
  assert.equal(loadServerConfig({ DATABASE_URL: "postgres://x", JWT_SECRET: SECRET }).seedDevelopmentData, false);
  assert.equal(
    loadServerConfig({ DATABASE_URL: "postgres://x", JWT_SECRET: SECRET, SEED_DEV_DATA: "true" }).seedDevelopmentData,
    true,
  );
});

test("production never seeds even with SEED_DEV_DATA", () => {
  assert.equal(
    loadServerConfig({ DATABASE_URL: "postgres://x", JWT_SECRET: SECRET, SEED_DEV_DATA: "true", NODE_ENV: "production" })
      .seedDevelopmentData,
    false,
  );
});

test("a real Postgres without JWT_SECRET refuses to start", () => {
  assert.throws(() => loadServerConfig({ DATABASE_URL: "postgres://x" }), /JWT_SECRET/);
});

test("production without JWT_SECRET refuses to start", () => {
  assert.throws(() => loadServerConfig({ NODE_ENV: "production", DATABASE_URL: "postgres://x" }), /JWT_SECRET/);
});

test("short or example JWT_SECRET is refused", () => {
  const base = { DATABASE_URL: "postgres://x" };
  assert.throws(() => loadServerConfig({ ...base, JWT_SECRET: "curto" }), /JWT_SECRET/);
  assert.throws(
    () => loadServerConfig({ ...base, JWT_SECRET: "troque_este_segredo_antes_de_ir_pra_producao" }),
    /JWT_SECRET/,
  );
  assert.equal(loadServerConfig({ ...base, JWT_SECRET: SECRET }).jwtSecret, SECRET);
});

test("production without DATABASE_URL refuses PGlite", () => {
  assert.throws(() => loadServerConfig({ NODE_ENV: "production", JWT_SECRET: SECRET }), /DATABASE_URL/);
  const config = loadServerConfig({ NODE_ENV: "production", JWT_SECRET: SECRET, ALLOW_PGLITE_IN_PRODUCTION: "true" });
  assert.equal(config.databaseUrl, undefined);
});

test("local development without JWT_SECRET gets a random secret", () => {
  const first = loadServerConfig({});
  const second = loadServerConfig({});
  assert.ok(first.jwtSecret.length >= 64);
  assert.notEqual(first.jwtSecret, second.jwtSecret);
});

test("default host is 127.0.0.1 outside production and 0.0.0.0 in production", () => {
  assert.equal(loadServerConfig({}).host, "127.0.0.1");
  assert.equal(
    loadServerConfig({ NODE_ENV: "production", DATABASE_URL: "postgres://x", JWT_SECRET: SECRET }).host,
    "0.0.0.0",
  );
  assert.equal(loadServerConfig({ HOST: "0.0.0.0" }).host, "0.0.0.0");
});

test("CORS_ORIGINS is split by comma with sane defaults", () => {
  assert.deepEqual(loadServerConfig({}).corsOrigins, ["http://localhost:8081", "http://localhost:19006"]);
  assert.deepEqual(loadServerConfig({ CORS_ORIGINS: "https://a.example, https://b.example" }).corsOrigins, [
    "https://a.example",
    "https://b.example",
  ]);
  const production = { NODE_ENV: "production", DATABASE_URL: "postgres://x", JWT_SECRET: SECRET };
  assert.deepEqual(loadServerConfig(production).corsOrigins, []);
});

test("docs are hidden in production unless EXPOSE_API_DOCS=true", () => {
  const production = { NODE_ENV: "production", DATABASE_URL: "postgres://x", JWT_SECRET: SECRET };
  assert.equal(loadServerConfig({}).exposeApiDocs, true);
  assert.equal(loadServerConfig(production).exposeApiDocs, false);
  assert.equal(loadServerConfig({ ...production, EXPOSE_API_DOCS: "true" }).exposeApiDocs, true);
});

test("TRUST_PROXY=true enables trustProxy", () => {
  assert.equal(loadServerConfig({}).trustProxy, false);
  assert.equal(loadServerConfig({ TRUST_PROXY: "true" }).trustProxy, true);
});
