import type { StoredSession } from "./token-storage";

// Web is development only: the session lives in module memory so no token reaches localStorage or sessionStorage.
let session: StoredSession | undefined;

export const tokenStorage = {
  async save(next: StoredSession): Promise<void> {
    session = next;
  },

  async load(): Promise<StoredSession | undefined> {
    return session;
  },

  async clear(): Promise<void> {
    session = undefined;
  },
};
