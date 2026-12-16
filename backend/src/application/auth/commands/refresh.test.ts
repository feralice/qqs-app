import { test } from "node:test";
import assert from "node:assert/strict";

import { InvalidRefreshTokenError, type User } from "../../../domain/auth/user.js";
import { REFRESH_TOKEN_REUSE_GRACE_MS, refresh } from "./refresh.js";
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

const rotatedAt = new Date("2026-10-01T12:00:00.000Z");
const secondsAfterRotation = (seconds: number) => new Date(rotatedAt.getTime() + seconds * 1000);

test("reusing a consumed refresh token is rejected and revokes the whole family", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });
  const deps = { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens };
  const rotated = await refresh({ ...deps, now: rotatedAt }, { refreshToken: "token-1" });

  await assert.rejects(
    () => refresh({ ...deps, now: secondsAfterRotation(REFRESH_TOKEN_REUSE_GRACE_MS / 1000 + 1) }, { refreshToken: "token-1" }),
    InvalidRefreshTokenError,
  );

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

test("the reuse grace window is 60 seconds", () => {
  assert.equal(REFRESH_TOKEN_REUSE_GRACE_MS, 60_000);
});

test("a lost-response retry within the grace window issues a new pair and keeps the family valid", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });
  const deps = { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens };
  const lost = await refresh({ ...deps, now: rotatedAt }, { refreshToken: "token-1" });

  const retried = await refresh({ ...deps, now: secondsAfterRotation(60) }, { refreshToken: "token-1" });

  assert.equal(retried.accessToken, "access:user-1:supervisor");
  assert.notEqual(retried.refreshToken, lost.refreshToken);
  assert.equal(refreshTokens.peek(lost.refreshToken)?.consumed, true);
  assert.equal(refreshTokens.peek(retried.refreshToken)?.familyId, "family-1");
  const next = await refresh({ ...deps, now: secondsAfterRotation(90) }, { refreshToken: retried.refreshToken });
  assert.equal(refreshTokens.peek(next.refreshToken)?.consumed, false);
});

test("a retry of a consumed token after the grace window revokes the family", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });
  const deps = { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens };
  const lost = await refresh({ ...deps, now: rotatedAt }, { refreshToken: "token-1" });

  await assert.rejects(
    () => refresh({ ...deps, now: secondsAfterRotation(61) }, { refreshToken: "token-1" }),
    InvalidRefreshTokenError,
  );

  assert.equal(refreshTokens.familySize("family-1"), 0);
  await assert.rejects(
    () => refresh({ ...deps, now: secondsAfterRotation(62) }, { refreshToken: lost.refreshToken }),
    InvalidRefreshTokenError,
  );
});

test("a retry within the grace window after the successor was used revokes the family", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });
  const deps = { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens };
  const first = await refresh({ ...deps, now: rotatedAt }, { refreshToken: "token-1" });
  const second = await refresh({ ...deps, now: secondsAfterRotation(5) }, { refreshToken: first.refreshToken });

  await assert.rejects(
    () => refresh({ ...deps, now: secondsAfterRotation(10) }, { refreshToken: "token-1" }),
    InvalidRefreshTokenError,
  );

  assert.equal(refreshTokens.familySize("family-1"), 0);
  assert.equal(refreshTokens.peek(second.refreshToken), undefined);
});

test("only one of two grace retries of the same lost response succeeds", async () => {
  const refreshTokens = await fakeRefreshTokens({
    "token-1": { userId: "user-1", familyId: "family-1", expiresAt: "2099-01-01T00:00:00.000Z" },
  });
  const deps = { users: usersWith(activeUser), tokens: fakeTokens, refreshTokens };
  await refresh({ ...deps, now: rotatedAt }, { refreshToken: "token-1" });
  const retryDeps = { ...deps, now: secondsAfterRotation(10) };

  const results = await Promise.allSettled([
    refresh(retryDeps, { refreshToken: "token-1" }),
    refresh(retryDeps, { refreshToken: "token-1" }),
  ]);

  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(refreshTokens.familySize("family-1"), 0);
});
