import type { OperationId } from "@qqs/contracts";

import { ConflictError } from "../../../domain/common/errors.js";
import type { User } from "../../../domain/auth/user.js";
import { runOnce, type IdempotencyStore } from "../../common/idempotency.js";
import {
  EmployeeNotFoundError,
  OperationIdReusedError,
  VisitNotFoundError,
  type Visit,
} from "../../../domain/visits/visit.js";

export type AdminVisitRepository = {
  findById(id: string): Promise<Visit | undefined>;
  save(visit: Visit): Promise<Visit>;
};

export type AdminActions = ReturnType<typeof createAdminActions>;

class VisitFinishedError extends ConflictError {
  constructor() {
    super("visit already completed");
  }
}

export function createAdminActions(
  repository: AdminVisitRepository,
  idempotency: IdempotencyStore,
  users: { findById(id: string): Promise<Pick<User, "id" | "active" | "role"> | undefined> },
) {
  // Reagendar fica em `rescheduleVisit` (application/visits): a regra, o motivo e o histórico são os mesmos para admin e técnico.
  function reassignVisit(input: {
    visitId: string;
    employeeId?: string;
    employeeIds?: string[];
    operationId: OperationId;
  }): Promise<Visit> {
    return runOnce(idempotency, input.operationId, "visit.reassign", async () => {
      const employeeIds = [...new Set(input.employeeIds ?? (input.employeeId ? [input.employeeId] : []))];
      if (employeeIds.length === 0) throw new EmployeeNotFoundError();

      const visit = await repository.findById(input.visitId);
      if (!visit) throw new VisitNotFoundError();
      if (visit.status === "completed") throw new VisitFinishedError();

      const team = await Promise.all(employeeIds.map((id) => users.findById(id)));
      if (team.some((employee) => !employee?.active || employee.role !== "employee")) throw new EmployeeNotFoundError();

      return repository.save({ ...visit, employeeId: employeeIds[0]!, employeeIds });
    }).then((visit) => {
      if (visit.id !== input.visitId) throw new OperationIdReusedError();
      return visit;
    });
  }

  function resolveAlert(input: { alertId: string; operationId: OperationId }): Promise<{ alertId: string; resolved: true }> {
    return runOnce(idempotency, input.operationId, "alert.resolve", async () => ({
      alertId: input.alertId,
      resolved: true as const,
    }));
  }

  return { reassignVisit, resolveAlert };
}
