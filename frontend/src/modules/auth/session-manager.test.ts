import { test } from "node:test";
import assert from "node:assert/strict";
import type { AuthUser, RefreshResponse } from "@qqs/contracts";

import { ApiError } from "../../shared/http/api-error";
import { createSessionManager, decodeTokenExpiry } from "./session-manager";
import type { StoredSession } from "./token-storage";
import { fakeJwt } from "./token-fixtures";

const NOW_MS = 1_800_000_000_000;
const nowSeconds = NOW_MS / 1000;
const user = { id: "user-1", name: "Ana", email: "ana@example.com", role: "employee" } as AuthUser;

function session(accessToken: string, refreshToken = "refresh-1"): StoredSession {
  return { accessToken, refreshToken, user };
}

function memoryStorage() {
  const saved: StoredSession[] = [];
  let cleared = 0;
  return {
    saved,
    get cleared() {
      return cleared;
    },
    async save(next: StoredSession) {
      saved.push(next);
    },
    async clear() {
      cleared += 1;
    },
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test("decodeTokenExpiry reads exp from a base64url JWT payload", () => {
  assert.equal(decodeTokenExpiry(fakeJwt(nowSeconds + 900)), (nowSeconds + 900) * 1000);
  assert.equal(decodeTokenExpiry("not-a-jwt"), undefined);
});

test("concurrent refresh calls share one request and persist the rotated pair", async () => {
  const pending = deferred<RefreshResponse>();
  const presented: string[] = [];
  const storage = memoryStorage();
  const manager = createSessionManager({
    refreshTokens: (refreshToken) => {
      presented.push(refreshToken);
      return pending.promise;
    },
    storage,
    now: () => NOW_MS,
  });
  manager.setSession(session("old-access"));
  const notified: (StoredSession | undefined)[] = [];
  manager.subscribe((next) => notified.push(next));

  const calls = [manager.refresh("old-access"), manager.refresh("old-access"), manager.refresh()];
  pending.resolve({ accessToken: "new-access", refreshToken: "refresh-2" });

  assert.deepEqual(await Promise.all(calls), ["new-access", "new-access", "new-access"]);
  assert.deepEqual(presented, ["refresh-1"]);
  assert.deepEqual(storage.saved, [session("new-access", "refresh-2")]);
  assert.deepEqual(notified, [session("new-access", "refresh-2")]);
  assert.equal(manager.getSession()?.refreshToken, "refresh-2");
});

test("refresh with a stale token returns the newer token without another request", async () => {
  let requests = 0;
  const manager = createSessionManager({
    refreshTokens: async () => {
      requests += 1;
      return { accessToken: "new-access", refreshToken: "refresh-2" };
    },
    storage: memoryStorage(),
    now: () => NOW_MS,
  });
  manager.setSession(session("old-access"));

  await manager.refresh("old-access");
  assert.equal(await manager.refresh("old-access"), "new-access");
  assert.equal(requests, 1);
});

test("a rejected refresh token clears the session and reports expiry", async () => {
  for (const status of [400, 401]) {
    const storage = memoryStorage();
    const expired: StoredSession[] = [];
    const manager = createSessionManager({
      refreshTokens: async () => {
        throw new ApiError(status);
      },
      storage,
      onExpired: (previous) => {
        expired.push(previous);
      },
      now: () => NOW_MS,
    });
    manager.setSession(session("old-access"));

    await assert.rejects(manager.refresh("old-access"));

    assert.equal(manager.getSession(), undefined);
    assert.equal(storage.cleared, 1);
    assert.deepEqual(expired, [session("old-access")]);
  }
});

test("a network failure during refresh keeps the session", async () => {
  const storage = memoryStorage();
  let expired = false;
  const manager = createSessionManager({
    refreshTokens: async () => {
      throw new TypeError("Network request failed");
    },
    storage,
    onExpired: () => {
      expired = true;
    },
    now: () => NOW_MS,
  });
  manager.setSession(session("old-access"));

  await assert.rejects(manager.refresh("old-access"), TypeError);

  assert.deepEqual(manager.getSession(), session("old-access"));
  assert.equal(storage.cleared, 0);
  assert.equal(expired, false);
});

test("a refresh that finishes after logout does not restore the session", async () => {
  const pending = deferred<RefreshResponse>();
  const storage = memoryStorage();
  const manager = createSessionManager({ refreshTokens: () => pending.promise, storage, now: () => NOW_MS });
  manager.setSession(session("old-access"));

  const refreshing = manager.refresh("old-access");
  manager.setSession(undefined);
  pending.resolve({ accessToken: "new-access", refreshToken: "refresh-2" });

  await assert.rejects(refreshing);
  assert.equal(manager.getSession(), undefined);
  assert.deepEqual(storage.saved, []);
});

test("getAccessToken refreshes proactively when the token expires within a minute", async () => {
  let requests = 0;
  const manager = createSessionManager({
    refreshTokens: async () => {
      requests += 1;
      return { accessToken: fakeJwt(nowSeconds + 900, "fresh"), refreshToken: "refresh-2" };
    },
    storage: memoryStorage(),
    now: () => NOW_MS,
  });
  manager.setSession(session(fakeJwt(nowSeconds + 30)));

  assert.equal(await manager.getAccessToken(), fakeJwt(nowSeconds + 900, "fresh"));
  assert.equal(requests, 1);
});

test("getAccessToken keeps a token that is still valid for longer than a minute", async () => {
  let requests = 0;
  const token = fakeJwt(nowSeconds + 600);
  const manager = createSessionManager({
    refreshTokens: async () => {
      requests += 1;
      return { accessToken: "unused", refreshToken: "unused" };
    },
    storage: memoryStorage(),
    now: () => NOW_MS,
  });
  manager.setSession(session(token));

  assert.equal(await manager.getAccessToken(), token);
  assert.equal(requests, 0);
});

test("getAccessToken falls back to the stored token when proactive refresh is offline", async () => {
  const token = fakeJwt(nowSeconds - 10);
  const manager = createSessionManager({
    refreshTokens: async () => {
      throw new TypeError("Network request failed");
    },
    storage: memoryStorage(),
    now: () => NOW_MS,
  });
  manager.setSession(session(token));

  assert.equal(await manager.getAccessToken(), token);
  assert.deepEqual(manager.getSession(), session(token));
});

test("settle waits for the in-flight refresh to persist the rotated pair", async () => {
  const pending = deferred<RefreshResponse>();
  const storage = memoryStorage();
  const manager = createSessionManager({ refreshTokens: () => pending.promise, storage, now: () => NOW_MS });
  manager.setSession(session("access-1"));
  const refreshing = manager.refresh();

  let settled = false;
  const settling = manager.settle().then(() => {
    settled = true;
  });
  await Promise.resolve();
  assert.equal(settled, false);

  pending.resolve({ accessToken: "access-2", refreshToken: "refresh-2" });
  await settling;
  await refreshing;
  assert.equal(storage.saved.at(-1)?.refreshToken, "refresh-2");
  assert.equal(manager.getSession()?.refreshToken, "refresh-2");
});

test("settle resolves without a refresh in flight and after a failed one", async () => {
  const manager = createSessionManager({
    refreshTokens: async () => {
      throw new TypeError("Network request failed");
    },
    storage: memoryStorage(),
    now: () => NOW_MS,
  });
  await manager.settle();
  manager.setSession(session("access-1"));

  const refreshing = manager.refresh().catch(() => undefined);
  await manager.settle();
  await refreshing;
  assert.equal(manager.getSession()?.refreshToken, "refresh-1");
});
