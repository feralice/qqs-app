import { test } from "node:test";
import assert from "node:assert/strict";

import { ConflictError, OperationIdReusedError } from "../../domain/common/errors.js";
import { runOnce, type IdempotencyStore, type StoredOperation } from "./idempotency.js";

function storeWith(row: StoredOperation<unknown>): IdempotencyStore & { saves: number } {
  return {
    saves: 0,
    async find<T>() {
      return row as StoredOperation<T>;
    },
    async save<T>(_operationId: string, _action: string, _actorId: string, result: T) {
      this.saves += 1;
      return result;
    },
  };
}

test("a legacy row without actor replays its result for the same action, whoever asks", async () => {
  const store = storeWith({ action: "resolve-alert", actorId: undefined, result: "stored" });
  let executed = false;
  const result = await runOnce(store, { operationId: "op-1", action: "resolve-alert", actorId: "sup-2" }, async () => {
    executed = true;
    return "fresh";
  });
  assert.equal(result, "stored");
  assert.equal(executed, false);
  assert.equal(store.saves, 0);
});

test("a legacy row without actor still refuses a different action as a conflict", async () => {
  const store = storeWith({ action: "resolve-alert", actorId: undefined, result: "stored" });
  await assert.rejects(
    runOnce(store, { operationId: "op-1", action: "reschedule", actorId: "sup-1" }, async () => "fresh"),
    (error) => error instanceof OperationIdReusedError && error instanceof ConflictError,
  );
});
