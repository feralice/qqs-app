import type {
  RefreshTokenConsumption,
  RefreshTokenRepository,
  StoredRefreshToken,
} from "../application/auth/ports.js";

type Row = StoredRefreshToken & { consumedAt?: Date };

export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly rows = new Map<string, Row>();

  async save(token: string, entry: StoredRefreshToken): Promise<void> {
    this.rows.set(token, { ...entry });
  }

  async rotate(
    oldToken: string,
    newToken: string,
    entry: { expiresAt: string },
    now: Date,
  ): Promise<RefreshTokenConsumption> {
    const row = this.rows.get(oldToken);
    if (!row) return { status: "unknown" };
    if (row.consumedAt) return { status: "reused", familyId: row.familyId };
    row.consumedAt = now;
    if (new Date(row.expiresAt).getTime() > now.getTime()) {
      this.rows.set(newToken, { userId: row.userId, familyId: row.familyId, expiresAt: entry.expiresAt });
    }
    return { status: "ok", entry: { userId: row.userId, familyId: row.familyId, expiresAt: row.expiresAt } };
  }

  async revokeFamily(familyId: string): Promise<void> {
    for (const [token, row] of this.rows) {
      if (row.familyId === familyId) this.rows.delete(token);
    }
  }

  async revoke(token: string): Promise<void> {
    const row = this.rows.get(token);
    if (row) await this.revokeFamily(row.familyId);
  }

  familySize(familyId: string): number {
    return [...this.rows.values()].filter((row) => row.familyId === familyId).length;
  }

  peek(token: string): (StoredRefreshToken & { consumed: boolean }) | undefined {
    const row = this.rows.get(token);
    return row && { userId: row.userId, familyId: row.familyId, expiresAt: row.expiresAt, consumed: Boolean(row.consumedAt) };
  }
}
