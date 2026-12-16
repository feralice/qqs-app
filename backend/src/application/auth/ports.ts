import type { UserId } from "@qqs/contracts";

import type { Actor } from "../../domain/common/actor.js";
import type { User } from "../../domain/auth/user.js";

export type UserRepository = {
  findByEmail(email: string): Promise<User | undefined>;
  findById(id: UserId): Promise<User | undefined>;
  list(): Promise<User[]>;
  save(user: User): Promise<void>;
};

export type EmployeeAdminRepository = UserRepository & {
  updateActiveEmployee(id: UserId, profile: Pick<User, "name" | "email">): Promise<User | undefined>;
  deactivateEmployee(id: UserId): Promise<boolean>;
};

export type PasswordHasher = {
  hash(plainText: string): Promise<string>;
  compare(plainText: string, hash: string): Promise<boolean>;
  needsRehash(hash: string): boolean;
  dummyCompare(plainText: string): Promise<void>;
};

export type AccessTokenPayload = Actor;

export type TokenService = {
  signAccessToken(payload: AccessTokenPayload): string;
  verifyAccessToken(token: string): AccessTokenPayload | undefined;
};

export type StoredRefreshToken = {
  userId: UserId;
  familyId: string;
  expiresAt: string;
};

export type RefreshTokenConsumption =
  | { status: "ok"; entry: StoredRefreshToken }
  | { status: "reused"; familyId: string }
  | { status: "unknown" };

export type RefreshTokenRotation = {
  expiresAt: string;
  // A consumed token presented again within this window, while its successor is still unused, rotates from the successor.
  reuseGraceMs: number;
};

export type RefreshTokenRepository = {
  save(token: string, entry: StoredRefreshToken): Promise<void>;
  rotate(oldToken: string, newToken: string, rotation: RefreshTokenRotation, now: Date): Promise<RefreshTokenConsumption>;
  revokeFamily(familyId: string): Promise<void>;
  revoke(token: string): Promise<void>;
};
