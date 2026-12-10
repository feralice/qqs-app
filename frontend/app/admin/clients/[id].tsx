import { useMemo } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useAuth } from "../../../src/modules/auth/AuthContext";
import { createClientApi } from "../../../src/modules/clients/client-api";
import { ClientEditorScreen } from "../../../src/modules/clients/ClientEditorScreen";
import { AppShell } from "../../../src/modules/auth/AppShell";

export default function EditClient() {
  const router = useRouter();
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>();
  const { accessToken } = useAuth();
  const api = useMemo(() => createClientApi(accessToken), [accessToken]);
  return (
    <AppShell>
      <ClientEditorScreen
        api={api}
        clientId={id}
        focusStock={section === "stock"}
        onDone={() => router.back()}
        onBack={() => router.back()}
      />
    </AppShell>
  );
}
