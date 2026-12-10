import type { EmployeeSummary, RegisterRequest } from "@qqs/contracts";

import { ApiError } from "../../shared/http/api-error";
import { getDefaultApiUrl } from "../auth/auth-api";

export type EmployeeProfile = Pick<RegisterRequest, "name" | "email">;

export function createEmployeeApi(accessToken?: string) {
  async function request(path: string, method = "GET", body?: EmployeeProfile | RegisterRequest) {
    const response = await fetch(`${getDefaultApiUrl()}/admin/employees${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new ApiError(response.status);
    return response;
  }

  return {
    async list(): Promise<EmployeeSummary[]> {
      return (await (await request("")).json()).items;
    },
    async create(body: RegisterRequest): Promise<EmployeeSummary> {
      return (await request("", "POST", body)).json();
    },
    async update(id: string, body: EmployeeProfile): Promise<EmployeeSummary> {
      return (await request(`/${encodeURIComponent(id)}`, "PATCH", body)).json();
    },
    async deactivate(id: string): Promise<void> {
      await request(`/${encodeURIComponent(id)}`, "DELETE");
    },
  };
}
