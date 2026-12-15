import { test } from "node:test";
import assert from "node:assert/strict";

import { createBrowserKeyValueStorage } from "./key-value-storage";

function fakeLocalStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
}

test("browser storage reads, writes and removes through localStorage", async () => {
  const storage = createBrowserKeyValueStorage(fakeLocalStorage());
  assert.equal(await storage.getItem("k"), null);

  await storage.setItem("k", "v");
  assert.equal(await storage.getItem("k"), "v");

  await storage.removeItem("k");
  assert.equal(await storage.getItem("k"), null);
});

test("browser storage without localStorage keeps data in memory", async () => {
  const storage = createBrowserKeyValueStorage(undefined);
  await storage.setItem("k", "v");
  assert.equal(await storage.getItem("k"), "v");
});

test("browser storage lists its keys", async () => {
  const values = new Map<string, string>([["a", "1"], ["b", "2"]]);
  const storage = createBrowserKeyValueStorage({
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    key: (index) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  });
  assert.deepEqual((await storage.keys()).sort(), ["a", "b"]);
});
