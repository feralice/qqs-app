import { test } from "node:test";
import assert from "node:assert/strict";

import { InvalidRefreshTokenError, type User } from "../../../domain/auth/user.js";
import { refresh } from "./refresh.js";
import { logout } from "./logout.js";
import type { StoredRefreshToken, TokenService, UserRepository } from "../ports.js";
import { InMemoryRefreshTokenRepository } from "../../../test-support/in-memory-refresh-token-repository.js";

const activeUser: User = {
  id: "user-1",
  name: "Ana Supervisor",
  email: "ana@qqs.app",
  passwordHash: "hashed:x",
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

const fakeTokens: TokenService = {
  signAccessToken: (payload) => `access:${payload.sub}:${payload.role}`,
  verifyAccessToken: () => undefined,
};

async function fakeRefreshTokens(seed?: Record<string, StoredRefreshToken>): Promise<InMemoryRefreshTokenRepository> {
  const repository = new InMemoryRefreshTokenRepository();
  for (const [token, entry] of Object.entries(seed ?? {})) await repository.save(token, entry);
  return repository;
}

test("refresh issues a new access token and rotates the refresh token", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });

  const result = await refresh(
    { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens },
    { refreshToken: "token-1" },
  );

  assert.equal(result.accessToken, "access:user-1:supervisor");
  assert.notEqual(result.refreshToken, "token-1");
  assert.equal(refreshTokens.peek("token-1")?.consumed, true);
  const rotated = refreshTokens.peek(result.refreshToken);
  assert.equal(rotated?.familyId, "family-1");
  assert.equal(rotated?.consumed, false);
});

test("refresh rejects an unknown token", async () => {
  const refreshTokens = await fakeRefreshTokens();
  await assert.rejects(
    () =>
      refresh(
        { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens },
        { refreshToken: "does-not-exist" },
      ),
    /invalid refresh token/,
  );
});

test("refresh rejects an expired token", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2000-01-01T00:00:00.000Z" },
  });

  await assert.rejects(
    () =>
      refresh(
        { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens },
        { refreshToken: "token-1" },
      ),
    /invalid refresh token/,
  );
});

test("refresh rejects a token revoked by logout", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });

  await logout({ refreshTokens }, { refreshToken: "token-1" });

  await assert.rejects(
    () =>
      refresh(
        { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens },
        { refreshToken: "token-1" },
      ),
    /invalid refresh token/,
  );
});

test("reusing a consumed refresh token is rejected and revokes the whole family", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });
  const deps = { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens };
  const rotated = await refresh(deps, { refreshToken: "token-1" });

  await assert.rejects(() => refresh(deps, { refreshToken: "token-1" }), InvalidRefreshTokenError);

  await assert.rejects(() => refresh(deps, { refreshToken: rotated.refreshToken }), InvalidRefreshTokenError);
  assert.equal(refreshTokens.peek(rotated.refreshToken), undefined);
});

test("refresh rejects a token of a deactivated user", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });

  await assert.rejects(
    () =>
      refresh(
        { users: usersWith({ ...activeUser, active: false }), tokens: fakeTokens, refreshTokens },
        { refreshToken: "token-1" },
      ),
    InvalidRefreshTokenError,
  );
});

test("a reused token after a legitimate rotation leaves no valid token in the family", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });
  const deps = { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens };
  const first = await refresh(deps, { refreshToken: "token-1" });
  const second = await refresh(deps, { refreshToken: first.refreshToken });

  await assert.rejects(() => refresh(deps, { refreshToken: "token-1" }), InvalidRefreshTokenError);

  assert.equal(refreshTokens.familySize("family-1"), 0);
  await assert.rejects(() => refresh(deps, { refreshToken: second.refreshToken }), InvalidRefreshTokenError);
});

test("an expired token does not produce a new token", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2000-01-01T00:00:00.000Z" },
  });

  await assert.rejects(
    () => refresh({ users: usersWith(activeUser), tokens: fakeTokens, refreshTokens }, { refreshToken: "token-1" }),
    InvalidRefreshTokenError,
  );
  assert.equal(refreshTokens.familySize("family-1"), 1);
});

test("a deactivated user loses every token of the family on refresh", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });

  await assert.rejects(
    () =>
      refresh(
        { users: usersWith({ ...activeUser, active: false }), tokens: fakeTokens, refreshTokens },
        { refreshToken: "token-1" },
      ),
    InvalidRefreshTokenError,
  );
  assert.equal(refreshTokens.familySize("family-1"), 0);
});
