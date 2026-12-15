import { test } from "node:test";
import assert from "node:assert/strict";

import { createMemoryKeyValueStorage } from "./key-value-storage";
import { wipeUserDeviceData } from "./wipe-user-device-data";

async function seed(queue: string | undefined) {
  const storage = createMemoryKeyValueStorage();
  await storage.setItem("u1:visits", "[]");
  await storage.setItem("u1:clients", "[]");
  await storage.setItem("u2:visits", "x");
  await storage.setItem("u2:sync-queue", '[{"operationId":"o"}]');
  if (queue !== undefined) await storage.setItem("u1:sync-queue", queue);
  return storage;
}

test("keeps a queue that still holds operations and removes the rest", async () => {
  const storage = await seed('[{"operationId":"o1","status":"pending"}]');
  await wipeUserDeviceData(storage, "u1");
  assert.deepEqual((await storage.keys()).sort(), ["u1:sync-queue", "u2:sync-queue", "u2:visits"]);
});

test("removes an empty queue too", async () => {
  const storage = await seed("[]");
  await wipeUserDeviceData(storage, "u1");
  assert.deepEqual((await storage.keys()).sort(), ["u2:sync-queue", "u2:visits"]);
});

test("works when there is no queue", async () => {
  const storage = await seed(undefined);
  await wipeUserDeviceData(storage, "u1");
  assert.deepEqual((await storage.keys()).sort(), ["u2:sync-queue", "u2:visits"]);
});

test("keeps an unreadable queue instead of risking data loss", async () => {
  const storage = await seed("{broken");
  await wipeUserDeviceData(storage, "u1");
  assert.ok((await storage.keys()).includes("u1:sync-queue"));
});
