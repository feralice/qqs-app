import { useRouter } from "expo-router";

import { AdminHomeScreen } from "../../../src/modules/admin/AdminHomeScreen";
import { useAdminData } from "../../../src/modules/admin/useAdminData";

export default function AdminIndex() {
  const router = useRouter();
  const { visits, employees, clients, schedule } = useAdminData();

  return (
    <AdminHomeScreen
      visits={visits}
      employees={employees}
      clients={clients}
      onOpenVisit={(id) => router.push(`/admin/visit/${encodeURIComponent(id)}` as never)}
      onOpenClients={() => router.navigate("/admin/clients" as never)}
      onOpenEmployees={() => router.navigate("/admin/employees" as never)}
      onOpenMap={() => router.push("/admin/map" as never)}
      onOpenHistory={() => router.push("/admin/history" as never)}
      onScheduleVisit={schedule}
    />
  );
}
