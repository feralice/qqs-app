import type { AdminDashboardSummary } from "@qqs/contracts";

import { ApiError } from "../../shared/http/api-error";
import { getDefaultApiUrl } from "../auth/auth-api";
import { authorizedFetch, type AuthCredentials } from "../auth/authorized-fetch";

export type AdminHistoryItem = {
  id: string;
  clientId: string;
  clientName?: string;
  employeeId: string;
  status: string;
  scheduledFor?: string;
  lateSync?: boolean;
};

export type AdminApi = {
  getDashboard(date: string): Promise<AdminDashboardSummary>;
  getHistory(filters: { from: string; to: string; employeeId?: string; status?: string; clientId?: string }): Promise<{ items: AdminHistoryItem[]; total: number }>;
  reassignVisit(visitId: string, employeeId: string, operationId: string): Promise<void>;
};

export function createAdminApi(credentials?: AuthCredentials, fetcher: typeof fetch = fetch, baseUrl?: string): AdminApi {
  async function request<T>(path: string, init?: Omit<RequestInit, "headers">): Promise<T> {
    const response = await authorizedFetch(credentials, fetcher, `${baseUrl ?? getDefaultApiUrl()}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...init,
    });
    if (!response.ok) throw new ApiError(response.status);
    return (await response.json()) as T;
  }

  return {
    getDashboard(date) {
      return request<AdminDashboardSummary>(`/admin/dashboard?date=${encodeURIComponent(date)}`);
    },
    getHistory(filters) {
      const query = new URLSearchParams(
        Object.entries(filters).filter((entry): entry is [string, string] =>
          typeof entry[1] === "string" && entry[1].trim() !== "",
        ),
      ).toString();
      return request<{ items: AdminHistoryItem[]; total: number }>(`/admin/history?${query}`);
    },
    async reassignVisit(visitId, employeeId, operationId) {
      await request(`/admin/visits/${visitId}/reassign`, { method: "POST", body: JSON.stringify({ employeeId, operationId }) });
    },
  };
}
