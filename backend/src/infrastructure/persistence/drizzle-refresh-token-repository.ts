import { createHash } from "node:crypto";

import { and, eq, inArray, isNull } from "drizzle-orm";

import type { Database } from "../db/database.js";
import { refreshTokens } from "../db/schema.js";
import type {
  RefreshTokenConsumption,
  RefreshTokenRepository,
  StoredRefreshToken,
} from "../../application/auth/ports.js";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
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
    entry: { expiresAt: string },
    now: Date,
  ): Promise<RefreshTokenConsumption> {
    const oldHash = hashToken(oldToken);
    // One transaction: the UPDATE row lock is held until the new token is inserted, so a concurrent
    // reuse waits, sees the token consumed and its revokeFamily also removes the token issued here.
    return this.db.transaction(async (tx) => {
      const [consumed] = await tx
        .update(refreshTokens)
        .set({ consumedAt: now })
        .where(and(eq(refreshTokens.tokenHash, oldHash), isNull(refreshTokens.consumedAt)))
        .returning();
      if (!consumed) {
        const [existing] = await tx
          .select({ familyId: refreshTokens.familyId })
          .from(refreshTokens)
          .where(eq(refreshTokens.tokenHash, oldHash));
        return existing ? { status: "reused", familyId: existing.familyId } : { status: "unknown" };
      }

      if (consumed.expiresAt.getTime() > now.getTime()) {
        await tx.insert(refreshTokens).values({
          tokenHash: hashToken(newToken),
          userId: consumed.userId,
          familyId: consumed.familyId,
          expiresAt: new Date(entry.expiresAt),
        });
      }
      return {
        status: "ok",
        entry: { userId: consumed.userId, familyId: consumed.familyId, expiresAt: consumed.expiresAt.toISOString() },
      };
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
