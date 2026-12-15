import { test } from "node:test";
import assert from "node:assert/strict";

import { LIMITS } from "./index.js";

test("LIMITS exposes the server input caps shared with the app", () => {
  assert.equal(LIMITS.name, 120);
  assert.equal(LIMITS.email, 254);
  assert.deepEqual(LIMITS.password, { min: 8, max: 72 });
  assert.equal(LIMITS.shortText, 500);
  assert.equal(LIMITS.longText, 5000);
  assert.equal(LIMITS.id, 128);
  assert.equal(LIMITS.listItems, 50);
  assert.equal(LIMITS.teamMembers, 20);
  assert.equal(LIMITS.refreshToken, 2048);
  assert.equal(LIMITS.cnpj, 32);
  assert.equal(LIMITS.timestamp, 64);
  assert.equal(LIMITS.photoUri, 400_000);
  assert.equal(LIMITS.accuracyMeters, 100_000);
});
