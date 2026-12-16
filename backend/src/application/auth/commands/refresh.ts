import { randomUUID } from "node:crypto";

import { InvalidRefreshTokenError } from "../../../domain/auth/user.js";
import type { RefreshTokenRepository, TokenService, UserRepository } from "../ports.js";
import { REFRESH_TOKEN_TTL_MS } from "./login.js";

// Covers a refresh response lost on a weak mobile signal: the client may retry with the token it still holds.
export const REFRESH_TOKEN_REUSE_GRACE_MS = 60_000;

export type RefreshInput = {
  refreshToken: string;
};

export type RefreshResult = {
  accessToken: string;
  refreshToken: string;
};

export async function refresh(
  deps: {
    users: UserRepository;
    tokens: TokenService;
    refreshTokens: RefreshTokenRepository;
    now?: Date;
  },
  input: RefreshInput,
): Promise<RefreshResult> {
  const now = deps.now ?? new Date();
  const newRefreshToken = randomUUID() + randomUUID();
  const rotation = await deps.refreshTokens.rotate(
    input.refreshToken,
    newRefreshToken,
    {
      expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS).toISOString(),
      reuseGraceMs: REFRESH_TOKEN_REUSE_GRACE_MS,
    },
    now,
  );
  if (rotation.status === "reused") {
    await deps.refreshTokens.revokeFamily(rotation.familyId);
    throw new InvalidRefreshTokenError();
  }
  if (rotation.status === "unknown") {
    throw new InvalidRefreshTokenError();
  }

  const stored = rotation.entry;
  if (new Date(stored.expiresAt).getTime() <= now.getTime()) {
    throw new InvalidRefreshTokenError();
  }

  const user = await deps.users.findById(stored.userId);
  if (!user || !user.active) {
    await deps.refreshTokens.revokeFamily(stored.familyId);
    throw new InvalidRefreshTokenError();
  }

  const accessToken = deps.tokens.signAccessToken({ sub: user.id, role: user.role });
  return { accessToken, refreshToken: newRefreshToken };
}
