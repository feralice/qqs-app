import type { RefreshResponse } from "@qqs/contracts";

import { ApiError } from "../../shared/http/api-error";
import type { StoredSession } from "./token-storage";

export type AccessTokenSource = {
  getAccessToken(): Promise<string | undefined>;
  refresh(staleAccessToken?: string): Promise<string>;
};

export type SessionManager = AccessTokenSource & {
  getSession(): StoredSession | undefined;
  setSession(session: StoredSession | undefined): void;
  subscribe(listener: (session: StoredSession | undefined) => void): () => void;
  // Resolves once any in-flight refresh has finished and persisted its outcome, whether it succeeded or not.
  settle(): Promise<void>;
};

export class SessionExpiredError extends Error {
  constructor() {
    super("session expired");
  }
}

const REFRESH_MARGIN_MS = 60_000;

export function decodeTokenExpiry(token: string): number | undefined {
  const payload = token.split(".")[1];
  if (!payload) return undefined;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const { exp } = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof exp === "number" ? exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}

function isRejectedRefreshToken(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 400 || error.status === 401);
}

export function createSessionManager(deps: {
  refreshTokens(refreshToken: string): Promise<RefreshResponse>;
  storage: { save(session: StoredSession): Promise<void>; clear(): Promise<void> };
  onExpired?: (previous: StoredSession) => void | Promise<void>;
  now?: () => number;
}): SessionManager {
  const now = deps.now ?? Date.now;
  const listeners = new Set<(session: StoredSession | undefined) => void>();
  let session: StoredSession | undefined;
  // The backend rotates refresh tokens and treats a reused one as theft, so only one refresh may be in flight.
  let inFlight: Promise<string> | undefined;

  function publish(next: StoredSession | undefined) {
    session = next;
    for (const listener of listeners) listener(next);
  }

  async function runRefresh(current: StoredSession): Promise<string> {
    let tokens: RefreshResponse;
    try {
      tokens = await deps.refreshTokens(current.refreshToken);
    } catch (error) {
      if (!isRejectedRefreshToken(error)) throw error;
      if (session === current) {
        publish(undefined);
        await deps.storage.clear();
        await deps.onExpired?.(current);
      }
      throw new SessionExpiredError();
    }
    if (session !== current) throw new SessionExpiredError();
    const next: StoredSession = { ...current, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
    publish(next);
    await deps.storage.save(next);
    return next.accessToken;
  }

  function refresh(staleAccessToken?: string): Promise<string> {
    if (inFlight) return inFlight;
    const current = session;
    if (!current) return Promise.reject(new SessionExpiredError());
    if (staleAccessToken !== undefined && staleAccessToken !== current.accessToken) {
      return Promise.resolve(current.accessToken);
    }
    inFlight = runRefresh(current).finally(() => {
      inFlight = undefined;
    });
    return inFlight;
  }

  return {
    getSession: () => session,
    setSession: publish,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    refresh,
    async settle() {
      await inFlight?.catch(() => undefined);
    },
    async getAccessToken() {
      if (inFlight) return inFlight.catch(() => session?.accessToken);
      const current = session;
      if (!current) return undefined;
      const expiresAt = decodeTokenExpiry(current.accessToken);
      if (expiresAt === undefined || expiresAt - now() > REFRESH_MARGIN_MS) return current.accessToken;
      try {
        return await refresh(current.accessToken);
      } catch {
        return session?.accessToken;
      }
    },
  };
}
