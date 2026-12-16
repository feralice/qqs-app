import type {
  RefreshTokenConsumption,
  RefreshTokenRepository,
  RefreshTokenRotation,
  StoredRefreshToken,
} from "../application/auth/ports.js";

type Row = StoredRefreshToken & { consumedAt?: Date; replacedBy?: string };

export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly rows = new Map<string, Row>();

  async save(token: string, entry: StoredRefreshToken): Promise<void> {
    this.rows.set(token, { ...entry });
  }

  async rotate(
    oldToken: string,
    newToken: string,
    rotation: RefreshTokenRotation,
    now: Date,
  ): Promise<RefreshTokenConsumption> {
    const row = this.rows.get(oldToken);
    if (!row) return { status: "unknown" };
    if (!row.consumedAt) return { status: "ok", entry: this.consume(oldToken, row, newToken, rotation, now) };

    const reused = { status: "reused", familyId: row.familyId } as const;
    if (now.getTime() - row.consumedAt.getTime() > rotation.reuseGraceMs || !row.replacedBy) return reused;
    const successor = this.rows.get(row.replacedBy);
    if (!successor || successor.consumedAt) return reused;
    return { status: "ok", entry: this.consume(row.replacedBy, successor, newToken, rotation, now) };
  }

  private consume(
    token: string,
    row: Row,
    newToken: string,
    rotation: RefreshTokenRotation,
    now: Date,
  ): StoredRefreshToken {
    row.consumedAt = now;
    if (new Date(row.expiresAt).getTime() > now.getTime()) {
      this.rows.set(newToken, { userId: row.userId, familyId: row.familyId, expiresAt: rotation.expiresAt });
      row.replacedBy = newToken;
    }
    this.rows.set(token, row);
    return { userId: row.userId, familyId: row.familyId, expiresAt: row.expiresAt };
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
