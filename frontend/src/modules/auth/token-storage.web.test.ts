import { test } from "node:test";
import assert from "node:assert/strict";

import { tokenStorage } from "./token-storage.web";

const session = {
  accessToken: "access",
  refreshToken: "refresh",
  user: { id: "u1", name: "Ana", email: "ana@example.com", role: "employee" },
} as never;

test("web token storage keeps the session in memory only", async () => {
  const written: string[] = [];
  const fake = {
    getItem: () => null,
    setItem: (key: string) => void written.push(key),
    removeItem: () => undefined,
  };
  Object.assign(globalThis, { localStorage: fake, sessionStorage: fake });

  await tokenStorage.save(session);

  assert.deepEqual(written, []);
  assert.deepEqual(await tokenStorage.load(), session);

  await tokenStorage.clear();
  assert.equal(await tokenStorage.load(), undefined);
});
