import { useMemo } from "react";

import { useAuth } from "../../../src/modules/auth/AuthContext";
import { createEmployeeApi } from "../../../src/modules/admin/employee-api";
import { EmployeesScreen } from "../../../src/modules/admin/EmployeesScreen";

export default function AdminEmployees() {
  const { accessToken } = useAuth();
  const api = useMemo(() => createEmployeeApi(accessToken), [accessToken]);
  return <EmployeesScreen api={api} />;
}
