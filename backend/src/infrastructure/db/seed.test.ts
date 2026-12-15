import { test } from "node:test";
import assert from "node:assert/strict";

import bcrypt from "bcryptjs";

import { createTestDatabase } from "./test-database.js";
import { seedDevelopmentData } from "./seed.js";
import { users } from "./schema.js";
import { BCRYPT_COST } from "../security/bcrypt-password-hasher.js";

test("seeded passwords use the production bcrypt cost", async () => {
  const db = await createTestDatabase();
  await seedDevelopmentData(db);
  const rows = await db.select().from(users);
  assert.ok(rows.length > 0);
  for (const row of rows) assert.equal(bcrypt.getRounds(row.passwordHash), BCRYPT_COST);
});
