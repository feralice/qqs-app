import { useMemo } from "react";
import { useRouter } from "expo-router";

import { useAuth } from "../../../src/modules/auth/AuthContext";
import { createClientApi } from "../../../src/modules/clients/client-api";
import { ClientEditorScreen } from "../../../src/modules/clients/ClientEditorScreen";
import { AppShell } from "../../../src/modules/auth/AppShell";

export default function NewClient() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const api = useMemo(() => createClientApi(accessToken), [accessToken]);
  return (
    <AppShell>
      <ClientEditorScreen api={api} onDone={() => router.back()} onBack={() => router.back()} />
    </AppShell>
  );
}
