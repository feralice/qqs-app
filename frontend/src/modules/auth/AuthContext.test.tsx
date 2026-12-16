import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import type { AuthUser, LoginResponse } from "@qqs/contracts";

import { ApiError } from "../../shared/http/api-error";
import { createMemoryKeyValueStorage } from "../sync/key-value-storage";
import type { AuthApi } from "./auth-api";
import { AuthProvider, useAuth } from "./AuthContext";
import { authorizedFetch } from "./authorized-fetch";
import { tokenStorage } from "./token-storage";

const user = { id: "user-1", name: "Ana", email: "ana@example.com", role: "employee" } as AuthUser;
const login: LoginResponse = { accessToken: "access-1", refreshToken: "refresh-1", user };

function fakeApi(refresh: AuthApi["refresh"]): AuthApi {
  return { login: async () => login, refresh, logout: async () => undefined };
}

async function renderProvider(api: AuthApi, storage = createMemoryKeyValueStorage()) {
  let auth!: ReturnType<typeof useAuth>;
  function Probe() {
    auth = useAuth();
    return null;
  }
  await act(async () => {
    create(React.createElement(AuthProvider, { api, storage, children: React.createElement(Probe) }));
  });
  await act(async () => {
    await auth.login("ana@example.com", "secret");
  });
  return { current: () => auth, storage };
}

const rejectOldToken: typeof fetch = async (_input, init) => {
  const authorization = (init?.headers as Record<string, string>).Authorization;
  return new Response("{}", { status: authorization === "Bearer access-2" ? 200 : 401 });
};

test("a refreshed token pair reaches React state and secure storage", async () => {
  const auth = await renderProvider(fakeApi(async () => ({ accessToken: "access-2", refreshToken: "refresh-2" })));

  await act(async () => {
    const response = await authorizedFetch(auth.current().session, rejectOldToken, "http://api.test/visits");
    assert.equal(response.status, 200);
  });

  assert.equal(auth.current().session.getSession()?.accessToken, "access-2");
  assert.equal((await tokenStorage.load())?.refreshToken, "refresh-2");
  await act(async () => auth.current().logout());
});

test("a rejected refresh logs out but keeps the pending sync queue", async () => {
  const storage = createMemoryKeyValueStorage();
  await storage.setItem("user-1:sync-queue", JSON.stringify([{ operationId: "op-1" }]));
  await storage.setItem("user-1:visits", "[]");
  const auth = await renderProvider(fakeApi(async () => {
    throw new ApiError(401);
  }), storage);

  await act(async () => {
    await authorizedFetch(auth.current().session, rejectOldToken, "http://api.test/visits");
  });

  assert.equal(auth.current().user, undefined);
  assert.equal(auth.current().session.getSession(), undefined);
  assert.equal(await tokenStorage.load(), undefined);
  assert.deepEqual(await storage.keys(), ["user-1:sync-queue"]);
});

test("an offline refresh keeps the user signed in", async () => {
  const auth = await renderProvider(fakeApi(async () => {
    throw new TypeError("Network request failed");
  }));

  await act(async () => {
    await authorizedFetch(auth.current().session, rejectOldToken, "http://api.test/visits");
  });

  assert.equal(auth.current().user?.id, "user-1");
  assert.equal((await tokenStorage.load())?.accessToken, "access-1");
  await act(async () => auth.current().logout());
});

test("logout during a refresh revokes the rotated token and leaves storage cleared", async () => {
  let finishRefresh!: () => void;
  const revoked: string[] = [];
  const api: AuthApi = {
    login: async () => login,
    refresh: () =>
      new Promise((resolve) => {
        finishRefresh = () => resolve({ accessToken: "access-2", refreshToken: "refresh-2" });
      }),
    logout: async (refreshToken) => {
      revoked.push(refreshToken);
    },
  };
  const auth = await renderProvider(api);

  await act(async () => {
    const refreshing = auth.current().session.refresh().catch(() => undefined);
    const loggingOut = auth.current().logout();
    finishRefresh();
    await Promise.all([refreshing, loggingOut]);
  });

  assert.deepEqual(revoked, ["refresh-2"]);
  assert.equal(auth.current().user, undefined);
  assert.equal(await tokenStorage.load(), undefined);
});
