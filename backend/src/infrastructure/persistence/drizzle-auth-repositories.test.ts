import { test } from "node:test";
import assert from "node:assert/strict";

import { sql } from "drizzle-orm";

import { createTestDatabase } from "../db/test-database.js";
import type { User } from "../../domain/auth/user.js";
import { DrizzleRefreshTokenRepository } from "./drizzle-refresh-token-repository.js";
import { DrizzleUserRepository } from "./drizzle-user-repository.js";

const ana: User = {
  id: "user-ana",
  name: "Ana",
  email: "ana@qqs.app",
  passwordHash: "hash",
  role: "employee",
  active: true,
};

test("user repository saves and finds a user by email and id", async () => {
  const users = new DrizzleUserRepository(await createTestDatabase());
  await users.save(ana);

  assert.deepEqual(await users.findByEmail("ana@qqs.app"), ana);
  assert.deepEqual(await users.findById("user-ana"), ana);
  assert.equal(await users.findByEmail("ninguem@qqs.app"), undefined);
});

test("user repository save updates an existing user", async () => {
  const users = new DrizzleUserRepository(await createTestDatabase());
  await users.save(ana);
  await users.save({ ...ana, name: "Ana Paula", active: false });

  const list = await users.list();
  assert.equal(list.length, 1);
  assert.equal(list[0].name, "Ana Paula");
  assert.equal(list[0].active, false);
});

test("user repository lists users ordered by name", async () => {
  const users = new DrizzleUserRepository(await createTestDatabase());
  await users.save({ ...ana, id: "u-2", email: "z@qqs.app", name: "Zélia" });
  await users.save({ ...ana, id: "u-1", email: "b@qqs.app", name: "Bruno" });

  assert.deepEqual((await users.list()).map((user) => user.name), ["Bruno", "Zélia"]);
});

async function refreshTokenRepository() {
  const db = await createTestDatabase();
  await new DrizzleUserRepository(db).save(ana);
  return { db, tokens: new DrizzleRefreshTokenRepository(db) };
}

const entry = { userId: "user-ana", familyId: "family-1", expiresAt: "2026-10-10T12:00:00.000Z" };
const now = new Date("2026-10-01T12:00:00.000Z");

test("refresh token repository stores only a hash of the token", async () => {
  const { db, tokens } = await refreshTokenRepository();
  await tokens.save("plain-token-value", entry);

  const rows = await db.execute(sql`SELECT * FROM refresh_tokens`);
  const dump = JSON.stringify(rows);
  assert.equal(dump.includes("plain-token-value"), false);
  assert.match(dump, /[0-9a-f]{64}/);
});

const next = { expiresAt: "2026-11-10T12:00:00.000Z" };

test("refresh token repository rotates a token once and reports reuse afterwards", async () => {
  const { tokens } = await refreshTokenRepository();
  await tokens.save("token-1", entry);

  assert.deepEqual(await tokens.rotate("token-1", "token-2", next, now), { status: "ok", entry });
  assert.deepEqual(await tokens.rotate("token-1", "token-3", next, now), { status: "reused", familyId: "family-1" });
  assert.deepEqual(await tokens.rotate("does-not-exist", "token-4", next, now), { status: "unknown" });
  assert.deepEqual(await tokens.rotate("token-3", "token-5", next, now), { status: "unknown" });
  assert.deepEqual(await tokens.rotate("token-2", "token-6", next, now), {
    status: "ok",
    entry: { userId: "user-ana", familyId: "family-1", expiresAt: next.expiresAt },
  });
});

test("refresh token repository does not issue a new token when the old one is expired", async () => {
  const { tokens } = await refreshTokenRepository();
  await tokens.save("token-1", entry);

  const result = await tokens.rotate("token-1", "token-2", next, new Date("2026-12-01T00:00:00.000Z"));

  assert.equal(result.status, "ok");
  assert.deepEqual(await tokens.rotate("token-2", "token-3", next, now), { status: "unknown" });
});

// PGlite serializes queries on a single connection, so this checks the conditional UPDATE logic, not row lock contention.
test("refresh token repository lets only one of two parallel rotations succeed", async () => {
  const { tokens } = await refreshTokenRepository();
  await tokens.save("token-1", entry);

  const results = await Promise.all([
    tokens.rotate("token-1", "token-a", next, now),
    tokens.rotate("token-1", "token-b", next, now),
  ]);

  assert.equal(results.filter((result) => result.status === "ok").length, 1);
  assert.equal(results.filter((result) => result.status === "reused").length, 1);
});

test("refresh token repository revoking the family after a reuse also removes the token issued by the winner", async () => {
  const { tokens } = await refreshTokenRepository();
  await tokens.save("token-1", entry);

  assert.equal((await tokens.rotate("token-1", "winner", next, now)).status, "ok");
  const loser = await tokens.rotate("token-1", "loser", next, now);
  assert.deepEqual(loser, { status: "reused", familyId: "family-1" });
  await tokens.revokeFamily("family-1");

  assert.deepEqual(await tokens.rotate("winner", "token-x", next, now), { status: "unknown" });
  assert.deepEqual(await tokens.rotate("loser", "token-y", next, now), { status: "unknown" });
});

test("refresh token repository revokes a family", async () => {
  const { tokens } = await refreshTokenRepository();
  await tokens.save("token-1", entry);
  await tokens.save("token-2", entry);
  await tokens.save("other", { ...entry, familyId: "family-2" });

  await tokens.revokeFamily("family-1");

  assert.deepEqual(await tokens.rotate("token-2", "token-3", next, now), { status: "unknown" });
  assert.equal((await tokens.rotate("other", "other-2", next, now)).status, "ok");
});

test("refresh token repository revoke removes the token", async () => {
  const { tokens } = await refreshTokenRepository();
  await tokens.save("token-1", entry);

  await tokens.revoke("token-1");

  assert.deepEqual(await tokens.rotate("token-1", "token-2", next, now), { status: "unknown" });
});
