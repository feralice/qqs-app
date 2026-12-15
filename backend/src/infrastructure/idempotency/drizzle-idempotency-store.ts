import { eq } from "drizzle-orm";
import type { OperationId } from "@qqs/contracts";

import type { Database } from "../db/database.js";
import { processedOperations } from "../db/schema.js";
import type { IdempotencyStore, StoredOperation } from "../../application/common/idempotency.js";

export class DrizzleIdempotencyStore implements IdempotencyStore {
  constructor(private readonly db: Database) {}

  async find<T>(operationId: OperationId): Promise<StoredOperation<T> | undefined> {
    const [row] = await this.db
      .select({ action: processedOperations.action, actorId: processedOperations.actorId, result: processedOperations.result })
      .from(processedOperations)
      .where(eq(processedOperations.operationId, operationId));
    return row ? { action: row.action, actorId: row.actorId ?? undefined, result: row.result as T } : undefined;
  }

  async save<T>(operationId: OperationId, action: string, actorId: string, result: T): Promise<T> {
    await this.db.insert(processedOperations).values({ operationId, action, actorId, result }).onConflictDoNothing();
    return (await this.find<T>(operationId))!.result;
  }
}
