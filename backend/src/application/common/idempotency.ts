import type { OperationId } from "@qqs/contracts";

import { OperationIdReusedError } from "../../domain/common/errors.js";

export type StoredOperation<T> = { action: string; actorId: string | undefined; result: T };

export type IdempotencyStore = {
  find<T>(operationId: OperationId): Promise<StoredOperation<T> | undefined>;
  save<T>(operationId: OperationId, action: string, actorId: string, result: T): Promise<T>;
};

export type OperationScope = { operationId: OperationId; action: string; actorId: string };

export async function runOnce<T>(store: IdempotencyStore, scope: OperationScope, execute: () => Promise<T>): Promise<T> {
  const previous = await store.find<T>(scope.operationId);
  if (previous) {
    // Rows written before actor scoping have no actor; they are only checked by action.
    const otherActor = previous.actorId !== undefined && previous.actorId !== scope.actorId;
    if (previous.action !== scope.action || otherActor) throw new OperationIdReusedError();
    return previous.result;
  }
  return store.save(scope.operationId, scope.action, scope.actorId, await execute());
}
