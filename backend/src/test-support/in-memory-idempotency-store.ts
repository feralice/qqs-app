import type { OperationId } from "@qqs/contracts";

import type { IdempotencyStore, StoredOperation } from "../application/common/idempotency.js";

export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly operations = new Map<OperationId, StoredOperation<unknown>>();

  async find<T>(operationId: OperationId): Promise<StoredOperation<T> | undefined> {
    return this.operations.get(operationId) as StoredOperation<T> | undefined;
  }

  async save<T>(operationId: OperationId, action: string, actorId: string, result: T): Promise<T> {
    if (!this.operations.has(operationId)) this.operations.set(operationId, { action, actorId, result });
    return this.operations.get(operationId)!.result as T;
  }
}
