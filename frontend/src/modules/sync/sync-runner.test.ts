import { test } from "node:test";
import assert from "node:assert/strict";
import type { AuthUser, VisitDetails } from "@qqs/contracts";

import { createSessionManager } from "../auth/session-manager";
import { createVisitApi } from "../visits/visit-api";

import { SyncQueue } from "./sync-queue";
import { createVisitOperationProcessor, syncPending } from "./sync-runner";

const remote = {} as VisitDetails;

function fakeApi(calls: string[], failOn?: string) {
  const record = (name: string) => {
    calls.push(name);
    if (name === failOn) throw new Error("offline");
    return remote;
  };
  return {
    createVisit: async (body: { id?: string }) => record(`create:${body.id}`),
    startVisit: async (id: string) => record(`start:${id}`),
    finishVisit: async (id: string) => record(`finish:${id}`),
  };
}

test("syncPending sends create, start and finish in order", async () => {
  const queue = new SyncQueue();
  await queue.enqueue({ operationId: "c", entityId: "v1", type: "visit.create", payload: { id: "v1", clientId: "client-001", scheduledFor: "2026-10-03T12:00:00.000Z" } });
  await queue.enqueue({ operationId: "s", entityId: "v1", type: "visit.start", payload: { operationId: "s", arrivedAt: "2026-10-03T12:05:00.000Z" } });
  await queue.enqueue({ operationId: "f", entityId: "v1", type: "visit.finish", payload: { operationId: "f", finishedAt: "2026-10-03T13:00:00.000Z" } });
  const calls: string[] = [];

  const result = await syncPending(queue, fakeApi(calls));

  assert.deepEqual(calls, ["create:v1", "start:v1", "finish:v1"]);
  assert.deepEqual(result, { remaining: 0 });
});

test("syncPending reports what is left when the network fails", async () => {
  const queue = new SyncQueue();
  await queue.enqueue({ operationId: "s", entityId: "v1", type: "visit.start", payload: {} });
  await queue.enqueue({ operationId: "f", entityId: "v1", type: "visit.finish", payload: {} });

  const result = await syncPending(queue, fakeApi([], "start:v1"));

  assert.deepEqual(result, { remaining: 2 });
});

test("an unknown operation type fails instead of being marked as synced", async () => {
  const queue = new SyncQueue();
  await queue.enqueue({ operationId: "x", entityId: "v1", type: "visit.unknown", payload: {} });

  await queue.process(createVisitOperationProcessor(fakeApi([])));

  assert.equal(queue.get("x")?.status, "failed");
});

function sessionWith(refreshTokens: (refreshToken: string) => Promise<{ accessToken: string; refreshToken: string }>) {
  const manager = createSessionManager({
    refreshTokens,
    storage: { save: async () => undefined, clear: async () => undefined },
  });
  manager.setSession({ accessToken: "expired", refreshToken: "refresh-1", user: { id: "u1" } as AuthUser });
  return manager;
}

const acceptOnlyRenewed: typeof fetch = async (_input, init) => {
  const authorization = (init?.headers as Record<string, string>).Authorization;
  return new Response("{}", { status: authorization === "Bearer renewed" ? 200 : 401 });
};

test("syncPending renews an expired access token and delivers the operation", async () => {
  const queue = new SyncQueue();
  await queue.enqueue({ operationId: "s", entityId: "v1", type: "visit.start", payload: {} });
  const session = sessionWith(async () => ({ accessToken: "renewed", refreshToken: "refresh-2" }));

  const result = await syncPending(queue, createVisitApi(session, acceptOnlyRenewed, "http://api.test"));

  assert.deepEqual(result, { remaining: 0 });
});

test("syncPending keeps the operation for a later retry when the refresh is offline", async () => {
  const queue = new SyncQueue();
  await queue.enqueue({ operationId: "s", entityId: "v1", type: "visit.start", payload: {} });
  const session = sessionWith(async () => {
    throw new TypeError("Network request failed");
  });

  const result = await syncPending(queue, createVisitApi(session, acceptOnlyRenewed, "http://api.test"));

  assert.deepEqual(result, { remaining: 1 });
  assert.equal(queue.pending()[0]?.status, "failed");
});
