import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AuthUser, LoginResponse } from "@qqs/contracts";

import { createAuthApi, type AuthApi } from "./auth-api";
import { deviceStorage } from "../sync/device-storage";
import type { KeyValueStorage } from "../sync/key-value-storage";
import { wipeUserDeviceData } from "../sync/wipe-user-device-data";
import { tokenStorage } from "./token-storage";

type AuthState = {
  user?: AuthUser;
  accessToken?: string;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({
  children,
  api = createAuthApi(),
  storage = deviceStorage,
}: {
  children: ReactNode;
  api?: AuthApi;
  storage?: KeyValueStorage;
}) {
  const [user, setUser] = useState<AuthUser>();
  const [accessToken, setAccessToken] = useState<string>();
  const [refreshToken, setRefreshToken] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tokenStorage.load().then((session) => {
      if (session) {
        setUser(session.user);
        setAccessToken(session.accessToken);
        setRefreshToken(session.refreshToken);
      }
      setLoading(false);
    });
  }, []);

  async function applySession(session: LoginResponse) {
    setUser(session.user);
    setAccessToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    await tokenStorage.save(session);
  }

  async function login(email: string, password: string) {
    await applySession(await api.login({ email, password }));
  }

  async function logout() {
    if (refreshToken) {
      await api.logout(refreshToken).catch(() => undefined);
    }
    const userId = user?.id;
    setUser(undefined);
    setAccessToken(undefined);
    setRefreshToken(undefined);
    await tokenStorage.clear();
    if (userId) {
      try {
        await wipeUserDeviceData(storage, userId);
      } catch {
        // State is already cleared; a storage failure must not surface as an unhandled rejection.
      }
    }
  }

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, login, logout }}>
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
