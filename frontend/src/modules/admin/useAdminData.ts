import { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import type { ClientSummary, EmployeeSummary, VisitDetails } from "@qqs/contracts";

import { useAuth } from "../auth/AuthContext";
import { createClientApi } from "../clients/client-api";
import { createLocalId } from "../sync/local-id";
import { createVisitApi } from "../visits/visit-api";
import type { AdminScheduleDraft } from "./AdminScheduleModal";

// Carrega visitas, técnicos e empresas do supervisor sempre que a aba ganha foco.
export function useAdminData() {
  const { accessToken } = useAuth();
  const visitApi = useMemo(() => createVisitApi(accessToken), [accessToken]);
  const clientApi = useMemo(() => createClientApi(accessToken), [accessToken]);
  const [visits, setVisits] = useState<VisitDetails[]>([]);
  const [employees, setEmployees] = useState<EmployeeSummary[]>([]);
  const [clients, setClients] = useState<ClientSummary[]>([]);

  const load = useCallback(async () => {
    const [nextVisits, nextEmployees, nextClients] = await Promise.allSettled([
      visitApi.listVisits(),
      visitApi.listEmployees(),
      clientApi.listClients(),
    ]);
    if (nextVisits.status === "fulfilled") setVisits(nextVisits.value);
    if (nextEmployees.status === "fulfilled") setEmployees(nextEmployees.value.filter((item) => item.role === "employee"));
    if (nextClients.status === "fulfilled") setClients(nextClients.value);
  }, [visitApi, clientApi]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const schedule = useCallback(
    async ({ client, employeeIds, scheduledFor }: AdminScheduleDraft) => {
      await visitApi.createVisit({ id: createLocalId(), clientId: client.id, employeeId: employeeIds[0], employeeIds, scheduledFor });
      await load();
    },
    [visitApi, load],
  );

  return { visits, employees, clients, schedule };
}
