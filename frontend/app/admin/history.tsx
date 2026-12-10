import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";

import { AdminHistoryScreen, type AdminHistoryItem } from "../../src/modules/admin/AdminHistoryScreen";
import { exportHistoryCsv } from "../../src/modules/admin/export-history";
import { createAdminApi } from "../../src/modules/admin/admin-api";
import { useAuth } from "../../src/modules/auth/AuthContext";
import { AppShell } from "../../src/modules/auth/AppShell";

function localDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function AdminHistory() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const api = useMemo(() => createAdminApi(accessToken), [accessToken]);
  const [period, setPeriod] = useState(() => {
    const today = new Date();
    return { from: localDate(new Date(today.getFullYear(), today.getMonth(), 1)), to: localDate(today) };
  });
  const [items, setItems] = useState<AdminHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const onFilter = useCallback((from: string, to: string) => setPeriod({ from, to }), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    void api.getHistory(period).then(
      ({ items: visits }) => {
        if (!active) return;
        setItems(visits.map((visit) => ({ ...visit, clientName: visit.clientName ?? "Empresa", scheduledFor: visit.scheduledFor ?? "" })));
      },
      () => { if (active) setError("Não foi possível buscar as visitas."); },
    ).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api, period]);

  return <AppShell><AdminHistoryScreen items={items} isLoading={loading} error={error} period={period}
    onExport={() => exportHistoryCsv(accessToken, period)} onFilter={onFilter} onBack={() => router.replace("/admin" as never)}
    onOpenVisit={(id) => router.push(`/admin/visit/${encodeURIComponent(id)}` as never)} /></AppShell>;
}
