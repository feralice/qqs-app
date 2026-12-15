import { test } from "node:test";
import assert from "node:assert/strict";

import bcrypt from "bcryptjs";

import { BcryptPasswordHasher } from "./bcrypt-password-hasher.js";

test("needsRehash is true for lower cost or unparsable hashes and false for the current cost", () => {
  const hasher = new BcryptPasswordHasher();
  assert.equal(hasher.needsRehash(bcrypt.hashSync("x", 10)), true);
  assert.equal(hasher.needsRehash(bcrypt.hashSync("x", 12)), false);
  assert.equal(hasher.needsRehash("not-a-bcrypt-hash"), true);
});
