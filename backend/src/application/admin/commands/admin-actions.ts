import type { OperationId } from "@qqs/contracts";

import { ConflictError, OperationIdReusedError } from "../../../domain/common/errors.js";
import type { User } from "../../../domain/auth/user.js";
import { runOnce, type IdempotencyStore } from "../../common/idempotency.js";
import { retryOnVisitConflict } from "../../visits/retry-on-visit-conflict.js";
import {
  EmployeeNotFoundError,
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
  function reassignVisit(input: {
    visitId: string;
    employeeId?: string;
    employeeIds?: string[];
    operationId: OperationId;
    actorId: string;
  }): Promise<Visit> {
    return runOnce(idempotency, { operationId: input.operationId, action: "visit.reassign", actorId: input.actorId }, () => retryOnVisitConflict(async () => {
      const employeeIds = [...new Set(input.employeeIds ?? (input.employeeId ? [input.employeeId] : []))];
      if (employeeIds.length === 0) throw new EmployeeNotFoundError();

      const visit = await repository.findById(input.visitId);
      if (!visit) throw new VisitNotFoundError();
      if (visit.status === "completed") throw new VisitFinishedError();

      const team = await Promise.all(employeeIds.map((id) => users.findById(id)));
      if (team.some((employee) => !employee?.active || employee.role !== "employee")) throw new EmployeeNotFoundError();

      return repository.save({ ...visit, employeeId: employeeIds[0]!, employeeIds });
    })).then((visit) => {
      if (visit.id !== input.visitId) throw new OperationIdReusedError();
      return visit;
    });
  }

  function resolveAlert(input: {
    alertId: string;
    operationId: OperationId;
    actorId: string;
  }): Promise<{ alertId: string; resolved: true }> {
    return runOnce(idempotency, { operationId: input.operationId, action: "alert.resolve", actorId: input.actorId }, async () => ({
      alertId: input.alertId,
      resolved: true as const,
    }));
  }

  return { reassignVisit, resolveAlert };
}
