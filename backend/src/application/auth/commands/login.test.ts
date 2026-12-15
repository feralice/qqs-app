import { test } from "node:test";
import assert from "node:assert/strict";

import type { User } from "../../../domain/auth/user.js";
import { login } from "./login.js";
import type {
  PasswordHasher,
  TokenService,
  UserRepository,
} from "../ports.js";
import { InMemoryRefreshTokenRepository } from "../../../test-support/in-memory-refresh-token-repository.js";

const activeUser: User = {
  id: "user-1",
  name: "Ana Supervisor",
  email: "ana@qqs.app",
  passwordHash: "hashed:correct-password",
  role: "supervisor",
  active: true,
};

function usersWith(...users: User[]): UserRepository {
  return {
    list: async () => users,
    findByEmail: async (email) => users.find((user) => user.email === email),
    findById: async (id) => users.find((user) => user.id === id),
    save: async () => undefined,
  };
}

let dummyCompareCalls = 0;
const fakeHasher: PasswordHasher = {
  needsRehash: (hash) => hash.startsWith("old:"),
  dummyCompare: async () => {
    dummyCompareCalls += 1;
  },
  hash: async (plainText) => `hashed:${plainText}`,
  compare: async (plainText, hash) => hash === `hashed:${plainText}`,
};

const fakeTokens: TokenService = {
  signAccessToken: (payload) => `access:${payload.sub}:${payload.role}`,
  verifyAccessToken: () => undefined,
};

function fakeRefreshTokens(): InMemoryRefreshTokenRepository {
  return new InMemoryRefreshTokenRepository();
}

test("login issues an access token and a stored refresh token for valid credentials", async () => {
  const refreshTokens = fakeRefreshTokens();
  const result = await login(
    { users: usersWith(activeUser), hasher: fakeHasher, tokens: fakeTokens, refreshTokens },
    { email: "ana@qqs.app", password: "correct-password" },
  );

  assert.equal(result.accessToken, "access:user-1:supervisor");
  assert.equal(result.user.email, "ana@qqs.app");
  const stored = refreshTokens.peek(result.refreshToken);
  assert.equal(stored?.userId, "user-1");
  assert.match(stored?.familyId ?? "", /^[0-9a-f-]{36}$/);
  assert.equal(stored?.consumed, false);
});

test("each login starts a new refresh token family", async () => {
  const refreshTokens = fakeRefreshTokens();
  const deps = { users: usersWith(activeUser), hasher: fakeHasher, tokens: fakeTokens, refreshTokens };
  const first = await login(deps, { email: "ana@qqs.app", password: "correct-password" });
  const second = await login(deps, { email: "ana@qqs.app", password: "correct-password" });

  assert.notEqual(refreshTokens.peek(first.refreshToken)?.familyId, refreshTokens.peek(second.refreshToken)?.familyId);
});

test("login rejects an unknown email", async () => {
  await assert.rejects(
    () =>
      login(
        { users: usersWith(activeUser), hasher: fakeHasher, tokens: fakeTokens, refreshTokens: fakeRefreshTokens() },
        { email: "missing@qqs.app", password: "correct-password" },
      ),
    /invalid credentials/,
  );
});

test("login rejects the wrong password", async () => {
  await assert.rejects(
    () =>
      login(
        { users: usersWith(activeUser), hasher: fakeHasher, tokens: fakeTokens, refreshTokens: fakeRefreshTokens() },
        { email: "ana@qqs.app", password: "wrong-password" },
      ),
    /invalid credentials/,
  );
});

test("login rejects an inactive user", async () => {
  const inactiveUser: User = { ...activeUser, active: false };
  await assert.rejects(
    () =>
      login(
        { users: usersWith(inactiveUser), hasher: fakeHasher, tokens: fakeTokens, refreshTokens: fakeRefreshTokens() },
        { email: "ana@qqs.app", password: "correct-password" },
      ),
    /invalid credentials/,
  );
});

test("login runs a dummy hash comparison for unknown and inactive users only", async () => {
  dummyCompareCalls = 0;
  const deps = { users: usersWith({ ...activeUser, email: "off@qqs.app", active: false }, activeUser), hasher: fakeHasher, tokens: fakeTokens, refreshTokens: fakeRefreshTokens() };
  await assert.rejects(() => login(deps, { email: "missing@qqs.app", password: "x" }), /invalid credentials/);
  assert.equal(dummyCompareCalls, 1);
  await assert.rejects(() => login(deps, { email: "off@qqs.app", password: "x" }), /invalid credentials/);
  assert.equal(dummyCompareCalls, 2);
  await login(deps, { email: "ana@qqs.app", password: "correct-password" });
  assert.equal(dummyCompareCalls, 2);
});

test("login rewrites a stale password hash after a successful compare", async () => {
  const saved: User[] = [];
  const stale: User = { ...activeUser, passwordHash: "old:correct-password" };
  const users = { ...usersWith(stale), save: async (user: User) => void saved.push(user) };
  const hasher: PasswordHasher = { ...fakeHasher, compare: async () => true };
  await login({ users, hasher, tokens: fakeTokens, refreshTokens: fakeRefreshTokens() }, { email: "ana@qqs.app", password: "correct-password" });
  assert.equal(saved.length, 1);
  assert.equal(saved[0]?.passwordHash, "hashed:correct-password");

  saved.length = 0;
  await login({ users: { ...users, findByEmail: async () => activeUser }, hasher: fakeHasher, tokens: fakeTokens, refreshTokens: fakeRefreshTokens() }, { email: "ana@qqs.app", password: "correct-password" });
  assert.equal(saved.length, 0);
});
