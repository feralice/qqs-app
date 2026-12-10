import type { AdminDashboardSummary, EmployeeSummary, VisitDetails } from "@qqs/contracts";

type VisitWithEmployee = VisitDetails & { employeeId?: string };

export function todayKey(): string {
  return new Date().toISOString().substring(0, 10);
}

export function visitsOnDate(visits: VisitDetails[], date: string): VisitDetails[] {
  return visits.filter((visit) => visit.scheduledFor?.startsWith(date));
}

export function countByDate(visits: VisitDetails[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const visit of visits) {
    if (!visit.scheduledFor) continue;
    const day = visit.scheduledFor.substring(0, 10);
    counts[day] = (counts[day] ?? 0) + 1;
  }
  return counts;
}

// Resumo calculado no aparelho, usado quando a API do painel ainda não respondeu.
export function buildDaySummary(
  visits: VisitDetails[],
  employees: EmployeeSummary[],
  date: string,
  now: string = new Date().toISOString(),
): AdminDashboardSummary {
  const dayVisits = visitsOnDate(visits, date) as VisitWithEmployee[];
  const overdue = dayVisits.filter(
    (visit) => visit.status !== "completed" && Boolean(visit.scheduledFor && visit.scheduledFor < now),
  );
  return {
    date,
    counts: {
      scheduled: dayVisits.filter((visit) => visit.status === "assigned").length,
      inProgress: dayVisits.filter((visit) => visit.status === "in_progress").length,
      completed: dayVisits.filter((visit) => visit.status === "completed").length,
      overdue: overdue.length,
    },
    alerts: overdue.map((visit) => ({
      id: `overdue:${visit.id}:${date}`,
      visitId: visit.id,
      type: "overdue" as const,
      message: `Visita atrasada: ${visit.clientName}`,
      createdAt: now,
    })),
    employees: employees.map((employee) => {
      const active = dayVisits.filter((visit) => visit.employeeId === employee.id && visit.status === "in_progress").length;
      return { ...employee, activeVisits: active, status: active > 0 ? ("busy" as const) : ("available" as const) };
    }),
    lastUpdatedAt: now,
    isLoaded: true,
  };
}

export function formatLongDate(date: string): string {
  const text = new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatShortDate(date: string): string {
  return date.split("-").reverse().join("/");
}
