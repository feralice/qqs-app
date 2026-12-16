import { createHash } from "node:crypto";

import { and, eq, inArray, isNull } from "drizzle-orm";

import type { Database } from "../db/database.js";
import { refreshTokens } from "../db/schema.js";
import type {
  RefreshTokenConsumption,
  RefreshTokenRepository,
  RefreshTokenRotation,
  StoredRefreshToken,
} from "../../application/auth/ports.js";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

type RefreshTokenRow = typeof refreshTokens.$inferSelect;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

function toEntry(row: RefreshTokenRow): StoredRefreshToken {
  return { userId: row.userId, familyId: row.familyId, expiresAt: row.expiresAt.toISOString() };
}

async function consume(
  tx: Transaction,
  tokenHash: string,
  newHash: string,
  rotation: RefreshTokenRotation,
  now: Date,
): Promise<RefreshTokenRow | undefined> {
  const [consumed] = await tx
    .update(refreshTokens)
    .set({ consumedAt: now })
    .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.consumedAt)))
    .returning();
  if (!consumed || consumed.expiresAt.getTime() <= now.getTime()) return consumed;

  await tx.insert(refreshTokens).values({
    tokenHash: newHash,
    userId: consumed.userId,
    familyId: consumed.familyId,
    expiresAt: new Date(rotation.expiresAt),
  });
  const [linked] = await tx
    .update(refreshTokens)
    .set({ replacedByHash: newHash })
    .where(eq(refreshTokens.tokenHash, tokenHash))
    .returning();
  return linked;
}

export class DrizzleRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly db: Database) {}

  async save(token: string, entry: StoredRefreshToken): Promise<void> {
    await this.db.insert(refreshTokens).values({
      tokenHash: hashToken(token),
      userId: entry.userId,
      familyId: entry.familyId,
      expiresAt: new Date(entry.expiresAt),
    });
  }

  async rotate(
    oldToken: string,
    newToken: string,
    rotation: RefreshTokenRotation,
    now: Date,
  ): Promise<RefreshTokenConsumption> {
    const oldHash = hashToken(oldToken);
    const newHash = hashToken(newToken);
    // One transaction: the UPDATE row lock is held until the new token is inserted, so a concurrent
    // reuse waits, sees the token consumed and its revokeFamily also removes the token issued here.
    return this.db.transaction(async (tx) => {
      const consumed = await consume(tx, oldHash, newHash, rotation, now);
      if (consumed) return { status: "ok", entry: toEntry(consumed) };

      const [existing] = await tx
        .select()
        .from(refreshTokens)
        .where(eq(refreshTokens.tokenHash, oldHash))
        .for("update");
      if (!existing) return { status: "unknown" };

      const reused = { status: "reused", familyId: existing.familyId } as const;
      const withinGrace =
        existing.consumedAt !== null && now.getTime() - existing.consumedAt.getTime() <= rotation.reuseGraceMs;
      if (!withinGrace || !existing.replacedByHash) return reused;

      // Lost-response retry: the successor was never used, so rotate from it. Its conditional UPDATE lets
      // at most one retry win; the link on the presented token is kept, so a second retry sees it consumed.
      const successor = await consume(tx, existing.replacedByHash, newHash, rotation, now);
      return successor ? { status: "ok", entry: toEntry(successor) } : reused;
    });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.db.delete(refreshTokens).where(eq(refreshTokens.familyId, familyId));
  }

  async revoke(token: string): Promise<void> {
    const family = this.db
      .select({ familyId: refreshTokens.familyId })
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, hashToken(token)));
    await this.db.delete(refreshTokens).where(inArray(refreshTokens.familyId, family));
  }
}
