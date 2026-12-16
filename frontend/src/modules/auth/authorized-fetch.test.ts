import { test } from "node:test";
import assert from "node:assert/strict";
import type { AuthUser, RefreshResponse } from "@qqs/contracts";

import { createSessionManager } from "./session-manager";
import { fakeJwt } from "./token-fixtures";
import { ApiError } from "../../shared/http/api-error";
import { authorizedFetch } from "./authorized-fetch";

const NOW_MS = 1_800_000_000_000;
const nowSeconds = NOW_MS / 1000;
const user = { id: "user-1", name: "Ana", email: "ana@example.com", role: "employee" } as AuthUser;
const OLD = fakeJwt(nowSeconds + 600, "old");
const NEW = fakeJwt(nowSeconds + 900, "new");

function setup(refreshTokens: (refreshToken: string) => Promise<RefreshResponse>) {
  let expired = 0;
  const manager = createSessionManager({
    refreshTokens,
    storage: { save: async () => undefined, clear: async () => undefined },
    onExpired: () => {
      expired += 1;
    },
    now: () => NOW_MS,
  });
  manager.setSession({ accessToken: OLD, refreshToken: "refresh-1", user });
  return { manager, expiredCount: () => expired };
}

function bearer(init?: RequestInit): string | undefined {
  return (init?.headers as Record<string, string> | undefined)?.Authorization;
}

function acceptOnly(token: string, seen: string[]): typeof fetch {
  return async (_input, init) => {
    const authorization = bearer(init) ?? "";
    seen.push(authorization);
    return new Response("{}", { status: authorization === `Bearer ${token}` ? 200 : 401 });
  };
}

test("a static token is attached as a bearer header", async () => {
  const seen: string[] = [];
  const response = await authorizedFetch("static", acceptOnly("static", seen), "http://api.test/x");
  assert.equal(response.status, 200);
  assert.deepEqual(seen, ["Bearer static"]);
});

test("five concurrent 401s trigger exactly one refresh and every request retries with the new token", async () => {
  let refreshes = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const { manager } = setup(async () => {
    refreshes += 1;
    await gate;
    return { accessToken: NEW, refreshToken: "refresh-2" };
  });
  const seen: string[] = [];
  const fetcher = acceptOnly(NEW, seen);

  const requests = Array.from({ length: 5 }, (_, index) =>
    authorizedFetch(manager, fetcher, `http://api.test/${index}`, { method: "POST", body: "{}" }),
  );
  await new Promise((resolve) => setTimeout(resolve, 10));
  release();
  const responses = await Promise.all(requests);

  assert.equal(refreshes, 1);
  assert.deepEqual(responses.map((response) => response.status), [200, 200, 200, 200, 200]);
  assert.equal(seen.filter((value) => value === `Bearer ${OLD}`).length, 5);
  assert.equal(seen.filter((value) => value === `Bearer ${NEW}`).length, 5);
});

test("the request is retried only once when the new token is also rejected", async () => {
  let refreshes = 0;
  const { manager } = setup(async () => {
    refreshes += 1;
    return { accessToken: NEW, refreshToken: "refresh-2" };
  });
  const seen: string[] = [];

  const response = await authorizedFetch(manager, acceptOnly("never", seen), "http://api.test/x");

  assert.equal(response.status, 401);
  assert.equal(refreshes, 1);
  assert.deepEqual(seen, [`Bearer ${OLD}`, `Bearer ${NEW}`]);
});

test("a revoked refresh token logs out and surfaces the original 401", async () => {
  const { manager, expiredCount } = setup(async () => {
    throw new ApiError(401);
  });
  const seen: string[] = [];

  const response = await authorizedFetch(manager, acceptOnly(NEW, seen), "http://api.test/x");

  assert.equal(response.status, 401);
  assert.equal(expiredCount(), 1);
  assert.equal(manager.getSession(), undefined);
  assert.deepEqual(seen, [`Bearer ${OLD}`]);
});

test("a network failure during refresh keeps the session and surfaces the original 401", async () => {
  const { manager, expiredCount } = setup(async () => {
    throw new TypeError("Network request failed");
  });

  const response = await authorizedFetch(manager, acceptOnly(NEW, []), "http://api.test/x");

  assert.equal(response.status, 401);
  assert.equal(expiredCount(), 0);
  assert.equal(manager.getSession()?.accessToken, OLD);
});

test("a token about to expire is refreshed before the request is sent", async () => {
  let refreshes = 0;
  const { manager } = setup(async () => {
    refreshes += 1;
    return { accessToken: NEW, refreshToken: "refresh-2" };
  });
  manager.setSession({ accessToken: fakeJwt(nowSeconds + 20, "old"), refreshToken: "refresh-1", user });
  const seen: string[] = [];

  const response = await authorizedFetch(manager, acceptOnly(NEW, seen), "http://api.test/x");

  assert.equal(response.status, 200);
  assert.equal(refreshes, 1);
  assert.deepEqual(seen, [`Bearer ${NEW}`]);
});

test("caller headers are preserved next to the bearer token", async () => {
  let headers: Record<string, string> | undefined;
  await authorizedFetch("static", async (_input, init) => {
    headers = init?.headers as Record<string, string>;
    return new Response("{}");
  }, "http://api.test/x", { headers: { "Content-Type": "application/json" } });

  assert.deepEqual(headers, { "Content-Type": "application/json", Authorization: "Bearer static" });
});
