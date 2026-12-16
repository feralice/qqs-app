import type { AccessTokenSource } from "./session-manager";

export type AuthCredentials = string | AccessTokenSource | undefined;

type AuthorizedInit = Omit<RequestInit, "headers"> & { headers?: Record<string, string> };

function withBearer(init: AuthorizedInit | undefined, token: string | undefined): RequestInit {
  return {
    ...init,
    headers: { ...init?.headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  };
}

// Retries once after a 401 with a refreshed token; on any refresh failure the original response is returned.
export async function authorizedFetch(
  credentials: AuthCredentials,
  fetcher: typeof fetch,
  url: string,
  init?: AuthorizedInit,
): Promise<Response> {
  if (typeof credentials !== "object") {
    return fetcher(url, withBearer(init, credentials));
  }
  const token = await credentials.getAccessToken();
  const response = await fetcher(url, withBearer(init, token));
  if (response.status !== 401 || !token) return response;
  let renewed: string;
  try {
    renewed = await credentials.refresh(token);
  } catch {
    return response;
  }
  return fetcher(url, withBearer(init, renewed));
}
