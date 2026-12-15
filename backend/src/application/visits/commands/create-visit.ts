import { randomUUID } from "node:crypto";
import type { ClientSummary } from "@qqs/contracts";

import type { Clock } from "../../common/clock.js";
import type { Actor } from "../../../domain/common/actor.js";
import type { User } from "../../../domain/auth/user.js";
import { ClientNotFoundError } from "../../../domain/clients/client.js";
import { EmployeeNotFoundError, VisitChangedConcurrentlyError, type Visit } from "../../../domain/visits/visit.js";
import type { VisitRepository } from "../ports.js";
import { getVisibleVisit } from "../queries/visit-queries.js";

export type CreateVisitDeps = {
  visits: Pick<VisitRepository, "findById" | "save">;
  clients: { findById(id: string): Promise<ClientSummary | undefined> };
  users: { findById(id: string): Promise<User | undefined> };
  clock: Clock;
};

export type CreateVisitInput = {
  actor: Actor;
  id?: string;
  clientId: string;
  employeeId?: string;
  employeeIds?: string[];
  scheduledFor?: string;
};

export type CreateVisitResult = { visit: Visit; created: boolean };

export async function createVisit(
  deps: CreateVisitDeps,
  input: CreateVisitInput,
  newId: () => string = randomUUID,
): Promise<CreateVisitResult> {
  const id = input.id || newId();
  if (await deps.visits.findById(id)) {
    return { visit: await getVisibleVisit(deps.visits, id, input.actor), created: false };
  }

  const client = await deps.clients.findById(input.clientId);
  if (!client?.active) throw new ClientNotFoundError();

  const requested = input.actor.role === "supervisor"
    ? (input.employeeIds ?? (input.employeeId ? [input.employeeId] : []))
    : [input.actor.sub];
  const employeeIds = [...new Set(requested)];
  if (employeeIds.length === 0) throw new EmployeeNotFoundError();
  const team = await Promise.all(employeeIds.map((employeeId) => deps.users.findById(employeeId)));
  if (team.some((employee) => !employee?.active || employee.role !== "employee")) throw new EmployeeNotFoundError();

  const scheduledFor = (input.scheduledFor ? new Date(input.scheduledFor) : deps.clock.now()).toISOString();
  try {
    const visit = await deps.visits.save({
      id,
      clientId: client.id,
      employeeId: employeeIds[0]!,
      employeeIds,
      scheduledFor,
      status: "assigned",
    });
    return { visit, created: true };
  } catch (error) {
    if (!(error instanceof VisitChangedConcurrentlyError)) throw error;
    return { visit: await getVisibleVisit(deps.visits, id, input.actor), created: false };
  }
}
