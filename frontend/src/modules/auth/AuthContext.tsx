import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { AuthUser } from "@qqs/contracts";

import { createAuthApi, type AuthApi } from "./auth-api";
import { deviceStorage } from "../sync/device-storage";
import type { KeyValueStorage } from "../sync/key-value-storage";
import { wipeUserDeviceData } from "../sync/wipe-user-device-data";
import { createSessionManager, type SessionManager } from "./session-manager";
import { tokenStorage, type StoredSession } from "./token-storage";

type AuthState = {
  user?: AuthUser;
  session: SessionManager;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

async function wipeQuietly(storage: KeyValueStorage, userId: string) {
  try {
    await wipeUserDeviceData(storage, userId);
  } catch {
    // State is already cleared; a storage failure must not surface as an unhandled rejection.
  }
}

export function AuthProvider({
  children,
  api = createAuthApi(),
  storage = deviceStorage,
}: {
  children: ReactNode;
  api?: AuthApi;
  storage?: KeyValueStorage;
}) {
  const apiRef = useRef(api);
  const storageRef = useRef(storage);
  apiRef.current = api;
  storageRef.current = storage;
  const [manager] = useState(() =>
    createSessionManager({
      refreshTokens: (refreshToken) => apiRef.current.refresh(refreshToken),
      storage: tokenStorage,
      onExpired: (previous) => wipeQuietly(storageRef.current, previous.user.id),
    }),
  );
  const [current, setCurrent] = useState<StoredSession>();
  const [loading, setLoading] = useState(true);

  useEffect(() => manager.subscribe(setCurrent), [manager]);

  useEffect(() => {
    // An expired access token is kept as is: the first request refreshes it, so booting offline still works.
    tokenStorage.load().then((session) => {
      if (session && !manager.getSession()) manager.setSession(session);
      setLoading(false);
    });
  }, [manager]);

  async function login(email: string, password: string) {
    const session = await api.login({ email, password });
    manager.setSession(session);
    await tokenStorage.save(session);
  }

  async function logout() {
    // A refresh in flight would rotate the token being revoked and could save it after the clear below.
    await manager.settle();
    const session = manager.getSession();
    if (session) {
      await api.logout(session.refreshToken).catch(() => undefined);
    }
    manager.setSession(undefined);
    await tokenStorage.clear();
    if (session) await wipeQuietly(storage, session.user.id);
  }

  return (
    <AuthContext.Provider value={{ user: current?.user, session: manager, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useOptionalAuth(): AuthState | undefined {
  return useContext(AuthContext);
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
