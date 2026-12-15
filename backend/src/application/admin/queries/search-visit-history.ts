import type { VisitStatus } from "@qqs/contracts";

import { ValidationError } from "../../../domain/common/errors.js";
import { assignedEmployeeIds, type Visit } from "../../../domain/visits/visit.js";

export type VisitHistoryRepository = { list(): Promise<Visit[]> };

export type VisitHistoryFilters = {
  from: string;
  to: string;
  employeeId?: string;
  status?: Extract<VisitStatus, "assigned" | "in_progress" | "completed">;
  clientId?: string;
};

const MAX_PERIOD_DAYS = 366;
const DAY_MS = 86_400_000;

export type VisitHistoryPage = { items: Visit[]; total: number };

export async function searchVisitHistory(
  repository: VisitHistoryRepository,
  filters: VisitHistoryFilters,
): Promise<VisitHistoryPage> {
  const days = (Date.parse(`${filters.to}T00:00:00.000Z`) - Date.parse(`${filters.from}T00:00:00.000Z`)) / DAY_MS;
  if (days > MAX_PERIOD_DAYS) throw new ValidationError("period too long");
  const from = `${filters.from}T00:00:00.000Z`;
  const to = `${filters.to}T23:59:59.999Z`;
  const items = (await repository.list())
    .filter((visit) => Boolean(visit.scheduledFor && visit.scheduledFor >= from && visit.scheduledFor <= to))
    .filter((visit) => !filters.employeeId || assignedEmployeeIds(visit).includes(filters.employeeId))
    .filter((visit) => !filters.status || visit.status === filters.status)
    .filter((visit) => !filters.clientId || visit.clientId === filters.clientId)
    .sort((a, b) => (b.scheduledFor ?? "").localeCompare(a.scheduledFor ?? ""));

  return { items, total: items.length };
}
