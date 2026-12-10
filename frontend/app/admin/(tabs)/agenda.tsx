import { useRouter } from "expo-router";

import { AdminAgendaScreen } from "../../../src/modules/admin/AdminAgendaScreen";
import { useAdminData } from "../../../src/modules/admin/useAdminData";

export default function AdminAgenda() {
  const router = useRouter();
  const { visits, employees, clients, schedule } = useAdminData();

  return (
    <AdminAgendaScreen
      visits={visits}
      employees={employees}
      clients={clients}
      onScheduleVisit={schedule}
      onOpenVisit={(id) => router.push(`/admin/visit/${encodeURIComponent(id)}` as never)}
    />
  );
}
