import { useCallback, useMemo, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";

import { useAuth } from "../../../src/modules/auth/AuthContext";
import { createClientApi } from "../../../src/modules/clients/client-api";
import { ClientsScreen } from "../../../src/modules/clients/ClientsScreen";

export default function AdminClients() {
  const router = useRouter();
  const { session } = useAuth();
  const api = useMemo(() => createClientApi(session), [session]);
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(useCallback(() => setReloadKey((value) => value + 1), []));

  return (
    <ClientsScreen
      api={api}
      reloadKey={reloadKey}
      onNewClient={() => router.push("/admin/clients/new" as never)}
      onOpenClient={(id, section) =>
        router.push((`/admin/clients/${encodeURIComponent(id)}${section ? `?section=${section}` : ""}`) as never)}
    />
  );
}
